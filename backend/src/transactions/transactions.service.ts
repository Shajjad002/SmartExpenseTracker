import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { normalizeDecimal, toScaled } from '../common/decimal.util';
import { AccountEntity } from '../accounts/account.entity';
import { CategoryEntity } from '../categories/category.entity';
import { isUniqueViolation } from '../common/persistence-errors';
import { LedgerEntryEntity } from './ledger-entry.entity';
import { TransactionEntity } from './transaction.entity';
import { CreateTransactionDto, ListTransactionsQuery, UpdateTransactionDto } from './transactions.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly dataSource: DataSource) {}

  async list(userId: string, query: ListTransactionsQuery) {
    const qb = this.dataSource.getRepository(TransactionEntity).createQueryBuilder('t')
      .where('t.userId = :userId AND t.isDeleted = 0', { userId });
    if (query.transactionType) qb.andWhere('t.transactionType = :type', { type: query.transactionType });
    if (query.accountId) qb.andWhere('(t.accountId = :accountId OR t.destinationAccountId = :accountId)', { accountId: query.accountId });
    if (query.categoryId) qb.andWhere('t.categoryId = :categoryId', { categoryId: query.categoryId });
    if (query.search) qb.andWhere('(t.description LIKE :search OR t.referenceNumber LIKE :search)', { search: `%${query.search}%` });
    if (query.from) qb.andWhere('t.transactionDate >= :from', { from: new Date(query.from) });
    if (query.to) qb.andWhere('t.transactionDate < DATEADD(day, 1, :to)', { to: new Date(query.to) });
    const [items, total] = await qb.orderBy('t.transactionDate', 'DESC').addOrderBy('t.id', 'DESC')
      .skip((query.page - 1) * query.pageSize).take(query.pageSize).getManyAndCount();
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async get(userId: string, id: string) {
    const transaction = await this.dataSource.getRepository(TransactionEntity).findOne({ where: { id, userId, isDeleted: false } });
    if (!transaction) throw new NotFoundException('Transaction not found.');
    const entries = await this.dataSource.getRepository(LedgerEntryEntity).find({ where: { userId, transactionId: id }, order: { id: 'ASC' } });
    return { ...transaction, ledgerEntries: entries };
  }

  create(userId: string, dto: CreateTransactionDto) {
    return this.dataSource.transaction('SERIALIZABLE', async (manager) => {
      if (dto.idempotencyKey) {
        const prior = await manager.getRepository(TransactionEntity).findOne({ where: { userId, idempotencyKey: dto.idempotencyKey } });
        if (prior) return prior;
      }
      const [source, destination] = await this.lockAccounts(manager, userId, dto.accountId, dto.destinationAccountId);
      this.assertTransaction(dto, source, destination);
      await this.assertCategory(manager, userId, dto);
      const amount = normalizeDecimal(dto.amount);
      if (toScaled(amount) <= 0n) throw new BadRequestException('amount must be greater than zero.');
      const destAmount = dto.transactionType === 'Transfer' ? normalizeDecimal(dto.destinationAmount ?? dto.amount) : null;
      const txRepo = manager.getRepository(TransactionEntity);
      const tx = await txRepo.save(txRepo.create({
        userId, accountId: source.id, destinationAccountId: destination?.id ?? null,
        categoryId: dto.categoryId ?? null, transactionType: dto.transactionType, amount,
        currencyCode: source.currencyCode, destinationAmount: destAmount,
        exchangeRate: dto.exchangeRate ?? null, exchangeRateAt: dto.exchangeRate ? new Date() : null,
        transactionDate: new Date(dto.transactionDate), description: dto.description ?? null,
        referenceNumber: dto.referenceNumber ?? null, idempotencyKey: dto.idempotencyKey ?? null,
        createdBy: userId,
      }));
      await this.post(manager, userId, tx, source, destination, amount, destAmount, dto.idempotencyKey ?? `tx:${tx.id}`);
      return tx;
    }).catch(async (error: unknown) => {
      // Concurrent retries can both pass the initial lookup. The unique key remains the final
      // arbiter; after the losing transaction rolls back, return the original result.
      if (dto.idempotencyKey && isUniqueViolation(error)) {
        const prior = await this.dataSource.getRepository(TransactionEntity).findOne({ where: { userId, idempotencyKey: dto.idempotencyKey } });
        if (prior) return prior;
      }
      throw error;
    });
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    return this.dataSource.transaction('SERIALIZABLE', async (manager) => {
      const current = await manager.getRepository(TransactionEntity).createQueryBuilder('t').setLock('pessimistic_write')
        .where('t.id = :id AND t.userId = :userId AND t.isDeleted = 0', { id, userId }).getOne();
      if (!current) throw new NotFoundException('Transaction not found.');
      if (current.status !== 'Posted') throw new ConflictException('Voided transactions cannot be edited.');
      if (current.rowVersion !== dto.rowVersion) throw new ConflictException('This transaction changed elsewhere. Reload and try again.');
      const entries = await manager.getRepository(LedgerEntryEntity).find({ where: { userId, transactionId: id }, order: { id: 'ASC' } });
      await this.reverse(manager, userId, current, entries, `edit:${id}:${current.rowVersion}`);
      current.status = 'Voided'; current.updatedAt = new Date(); current.updatedBy = userId;
      await manager.getRepository(TransactionEntity).save(current);
      // New posting is an independently auditable replacement linked through the reversal entries.
      const { rowVersion: _version, idempotencyKey: _key, ...replacement } = dto;
      const created = await this.createWithin(manager, userId, replacement);
      return { ...created, supersedesTransactionId: id };
    });
  }

  async void(userId: string, id: string) {
    return this.dataSource.transaction('SERIALIZABLE', async (manager) => {
      const tx = await manager.getRepository(TransactionEntity).createQueryBuilder('t').setLock('pessimistic_write')
        .where('t.id = :id AND t.userId = :userId AND t.isDeleted = 0', { id, userId }).getOne();
      if (!tx) throw new NotFoundException('Transaction not found.');
      if (tx.status === 'Voided') return tx;
      const entries = await manager.getRepository(LedgerEntryEntity).find({ where: { userId, transactionId: id }, order: { id: 'ASC' } });
      await this.reverse(manager, userId, tx, entries, `void:${id}`);
      tx.status = 'Voided'; tx.updatedAt = new Date(); tx.updatedBy = userId;
      return manager.getRepository(TransactionEntity).save(tx);
    });
  }

  private async createWithin(manager: EntityManager, userId: string, dto: CreateTransactionDto) {
    const [source, destination] = await this.lockAccounts(manager, userId, dto.accountId, dto.destinationAccountId);
    this.assertTransaction(dto, source, destination); await this.assertCategory(manager, userId, dto);
    const amount = normalizeDecimal(dto.amount); if (toScaled(amount) <= 0n) throw new BadRequestException('amount must be greater than zero.');
    const destinationAmount = dto.transactionType === 'Transfer' ? normalizeDecimal(dto.destinationAmount ?? dto.amount) : null;
    const repo = manager.getRepository(TransactionEntity);
    const tx = await repo.save(repo.create({ userId, accountId: source.id, destinationAccountId: destination?.id ?? null,
      categoryId: dto.categoryId ?? null, transactionType: dto.transactionType, amount, currencyCode: source.currencyCode,
      destinationAmount, exchangeRate: dto.exchangeRate ?? null, exchangeRateAt: dto.exchangeRate ? new Date() : null,
      transactionDate: new Date(dto.transactionDate), description: dto.description ?? null, referenceNumber: dto.referenceNumber ?? null,
      idempotencyKey: dto.idempotencyKey ?? null, createdBy: userId }));
    await this.post(manager, userId, tx, source, destination, amount, destinationAmount, dto.idempotencyKey ?? `tx:${tx.id}`);
    return tx;
  }

  private async lockAccounts(manager: EntityManager, userId: string, sourceId: string, destinationId?: string) {
    const ids = [...new Set([sourceId, destinationId].filter((v): v is string => Boolean(v)))].sort((a, b) => BigInt(a) < BigInt(b) ? -1 : 1);
    const rows = await manager.getRepository(AccountEntity).createQueryBuilder('a').setLock('pessimistic_write')
      .where('a.userId = :userId AND a.isDeleted = 0 AND a.isActive = 1 AND a.id IN (:...ids)', { userId, ids }).getMany();
    const source = rows.find((a) => a.id === sourceId); const destination = destinationId ? rows.find((a) => a.id === destinationId) : undefined;
    if (!source || (destinationId && !destination)) throw new BadRequestException('Choose active accounts that belong to your profile.');
    return [source, destination] as const;
  }

  private assertTransaction(dto: CreateTransactionDto, source: AccountEntity, destination?: AccountEntity) {
    if (dto.currencyCode !== source.currencyCode) throw new BadRequestException('currencyCode must match the source account.');
    if (dto.transactionType === 'Transfer') {
      if (!destination || destination.id === source.id) throw new BadRequestException('Transfer requires a different destination account.');
      if (destination.currencyCode !== source.currencyCode) {
        if (!dto.destinationAmount || !dto.exchangeRate || toScaled(normalizeDecimal(dto.destinationAmount)) <= 0n) {
          throw new BadRequestException('Cross-currency transfers require positive destinationAmount and exchangeRate.');
        }
        const [whole, fraction = ''] = dto.exchangeRate.split('.');
        const rateScaled = BigInt(whole + fraction.padEnd(8, '0'));
        if (rateScaled <= 0n) throw new BadRequestException('exchangeRate must be greater than zero.');
        const expectedDestination = (toScaled(normalizeDecimal(dto.amount)) * rateScaled + 50_000_000n) / 100_000_000n;
        if (expectedDestination !== toScaled(normalizeDecimal(dto.destinationAmount))) {
          throw new BadRequestException('destinationAmount must match amount multiplied by exchangeRate, rounded to 4 decimals.');
        }
      } else if (dto.exchangeRate || (dto.destinationAmount && normalizeDecimal(dto.destinationAmount) !== normalizeDecimal(dto.amount))) {
        throw new BadRequestException('Same-currency transfers must use the source amount without an exchange rate.');
      }
    } else if (destination || dto.destinationAmount || dto.exchangeRate) throw new BadRequestException('Destination and exchange-rate fields are only valid for transfers.');
    if (dto.transactionType === 'Income' && !dto.categoryId) throw new BadRequestException('Income requires a category.');
    if (dto.transactionType === 'Expense' && !dto.categoryId) throw new BadRequestException('Expense requires a category.');
  }

  private async assertCategory(manager: EntityManager, userId: string, dto: CreateTransactionDto) {
    if (!dto.categoryId) return;
    const category = await manager.getRepository(CategoryEntity).createQueryBuilder('c')
      .where('c.id = :id AND c.isActive = 1 AND (c.isSystem = 1 OR c.userId = :userId)', { id: dto.categoryId, userId }).getOne();
    if (!category) throw new BadRequestException('Choose an active category that belongs to your profile.');
    if (category.type !== dto.transactionType && dto.transactionType !== 'Transfer') throw new BadRequestException('Category type must match the transaction type.');
    if (dto.transactionType === 'Transfer') throw new BadRequestException('Transfers cannot have a category.');
  }

  private async post(manager: EntityManager, userId: string, tx: TransactionEntity, source: AccountEntity, destination: AccountEntity | undefined, amount: string, destAmount: string | null, key: string) {
    const repo = manager.getRepository(LedgerEntryEntity);
    const rows: Partial<LedgerEntryEntity>[] = tx.transactionType === 'Income'
      ? [{ userId, transactionId: tx.id, accountId: source.id, entrySide: 'Credit', amount, currencyCode: source.currencyCode, idempotencyKey: `${key}:credit` }]
      : tx.transactionType === 'Expense'
        ? [{ userId, transactionId: tx.id, accountId: source.id, entrySide: 'Debit', amount, currencyCode: source.currencyCode, idempotencyKey: `${key}:debit` }]
        : [
            { userId, transactionId: tx.id, accountId: source.id, entrySide: 'Debit', amount, currencyCode: source.currencyCode, idempotencyKey: `${key}:debit` },
            { userId, transactionId: tx.id, accountId: destination!.id, entrySide: 'Credit', amount: destAmount!, currencyCode: destination!.currencyCode, idempotencyKey: `${key}:credit` },
          ];
    await repo.save(rows.map((row) => repo.create(row)));
  }

  private async reverse(manager: EntityManager, userId: string, tx: TransactionEntity, entries: LedgerEntryEntity[], key: string) {
    const repo = manager.getRepository(LedgerEntryEntity);
    for (const entry of entries.filter((e) => !e.reversalOfEntryId)) {
      await repo.save(repo.create({ userId, transactionId: tx.id, accountId: entry.accountId,
        entrySide: entry.entrySide === 'Credit' ? 'Debit' : 'Credit', amount: entry.amount,
        currencyCode: entry.currencyCode, reversalOfEntryId: entry.id, idempotencyKey: `${key}:${entry.id}` }));
    }
  }
}
