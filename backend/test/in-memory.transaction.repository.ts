import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InMemoryAccountRepository, InMemoryCategoryRepository } from './in-memory.catalog.repositories';
import { TransactionEntity } from '../src/transactions/transaction.entity';
import { ITransactionRepository } from '../src/transactions/transaction.repository';
import { assertTransaction } from '../src/transactions/transaction.rules';
import { CreateTransactionDto, ListTransactionsQuery, UpdateTransactionDto } from '../src/transactions/transactions.dto';

let transactionSeq = 50_000;

/** Small in-memory adapter for HTTP contract tests; it deliberately avoids SQL Server. */
export class InMemoryTransactionRepository implements ITransactionRepository {
  readonly rows = new Map<string, TransactionEntity>();

  constructor(
    private readonly accounts: InMemoryAccountRepository,
    private readonly categories: InMemoryCategoryRepository,
  ) {}

  async list(userId: string, query: ListTransactionsQuery) {
    const filtered = [...this.rows.values()]
      .filter((row) => row.userId === userId && !row.isDeleted)
      .filter((row) => !query.transactionType || row.transactionType === query.transactionType)
      .filter((row) => !query.accountId || row.accountId === query.accountId || row.destinationAccountId === query.accountId)
      .filter((row) => !query.categoryId || row.categoryId === query.categoryId)
      .filter((row) => !query.search || `${row.description ?? ''} ${row.referenceNumber ?? ''}`.toLowerCase().includes(query.search.toLowerCase()))
      .filter((row) => !query.from || row.transactionDate >= new Date(query.from))
      .filter((row) => !query.to || row.transactionDate < new Date(new Date(query.to).getTime() + 86_400_000))
      .sort((a, b) => b.transactionDate.getTime() - a.transactionDate.getTime() || Number(b.id) - Number(a.id));
    const start = (query.page - 1) * query.pageSize;
    return { items: filtered.slice(start, start + query.pageSize), page: query.page, pageSize: query.pageSize, total: filtered.length };
  }

  async get(userId: string, id: string) {
    const row = this.owned(userId, id);
    return { ...row, ledgerEntries: [] };
  }

  async create(userId: string, dto: CreateTransactionDto) {
    if (dto.idempotencyKey) {
      const prior = [...this.rows.values()].find((row) => row.userId === userId && row.idempotencyKey === dto.idempotencyKey);
      if (prior) return { ...prior };
    }
    const source = await this.accounts.findOwned(userId, dto.accountId);
    const destination = dto.destinationAccountId ? await this.accounts.findOwned(userId, dto.destinationAccountId) : undefined;
    if (!source || !source.isActive || (dto.destinationAccountId && (!destination || !destination.isActive))) {
      throw new BadRequestException('Choose active accounts that belong to your profile.');
    }
    assertTransaction(dto, source, destination ?? undefined);
    if (dto.categoryId) {
      const category = await this.categories.findVisible(userId, dto.categoryId);
      if (!category || !category.isActive || (!category.isSystem && category.userId !== userId)) {
        throw new BadRequestException('Choose an active category that belongs to your profile.');
      }
      if (category.type !== dto.transactionType) throw new BadRequestException('Category type must match the transaction type.');
    }
    const row = Object.assign(new TransactionEntity(), {
      id: String(++transactionSeq), userId, accountId: source.id,
      destinationAccountId: destination?.id ?? null, categoryId: dto.categoryId ?? null,
      transactionType: dto.transactionType, amount: Number(dto.amount).toFixed(4), currencyCode: source.currencyCode,
      destinationAmount: dto.destinationAmount ? Number(dto.destinationAmount).toFixed(4) : null,
      exchangeRate: dto.exchangeRate ?? null, exchangeRateAt: dto.exchangeRate ? new Date() : null,
      transactionDate: new Date(dto.transactionDate), description: dto.description ?? null,
      referenceNumber: dto.referenceNumber ?? null, receiptStorageKey: null, receiptContentType: null,
      receiptFileName: null, status: 'Posted', idempotencyKey: dto.idempotencyKey ?? null,
      createdAt: new Date(), createdBy: userId, updatedAt: null, updatedBy: null,
      isDeleted: false, rowVersion: 1,
    });
    this.rows.set(row.id, row);
    return { ...row };
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    const current = this.owned(userId, id);
    if (current.status !== 'Posted') throw new ConflictException('Voided transactions cannot be edited.');
    if (current.rowVersion !== dto.rowVersion) throw new ConflictException('This transaction changed elsewhere. Reload and try again.');
    current.status = 'Voided';
    current.updatedAt = new Date();
    current.updatedBy = userId;
    const { rowVersion: _version, idempotencyKey: _key, ...replacement } = dto;
    const created = await this.create(userId, replacement);
    return { ...created, supersedesTransactionId: id };
  }

  async void(userId: string, id: string) {
    const row = this.owned(userId, id);
    if (row.status === 'Posted') {
      row.status = 'Voided';
      row.updatedAt = new Date();
      row.updatedBy = userId;
    }
    return { ...row };
  }

  async attachReceipt(userId: string, id: string, receipt: { storageKey: string; contentType: string; fileName: string }) {
    const row = this.owned(userId, id);
    Object.assign(row, { receiptStorageKey: receipt.storageKey, receiptContentType: receipt.contentType, receiptFileName: receipt.fileName });
    return { ...row };
  }

  async countAllForAdmin() {
    return [...this.rows.values()].filter((row) => !row.isDeleted).length;
  }

  private owned(userId: string, id: string) {
    const row = this.rows.get(id);
    if (!row || row.userId !== userId || row.isDeleted) throw new NotFoundException('Transaction not found.');
    return row;
  }
}
