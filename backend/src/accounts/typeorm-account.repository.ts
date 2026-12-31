import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DuplicateNameError, isUniqueViolation } from '../common/persistence-errors';
import { LedgerEntryEntity } from '../transactions/ledger-entry.entity';
import { AccountEntity } from './account.entity';
import { AccountPatch, IAccountRepository, MovementTotals, NewAccount } from './account.repository';

@Injectable()
export class TypeOrmAccountRepository implements IAccountRepository {
  constructor(
    @InjectRepository(AccountEntity) private readonly accounts: Repository<AccountEntity>,
    @InjectRepository(LedgerEntryEntity) private readonly ledger: Repository<LedgerEntryEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(data: NewAccount): Promise<AccountEntity> {
    try {
      return await this.accounts.save(this.accounts.create({ ...data, createdBy: data.userId }));
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  list(userId: string, opts: { includeArchived: boolean }) {
    return this.accounts.find({
      where: opts.includeArchived
        ? { userId, isDeleted: false }
        : { userId, isDeleted: false, isActive: true },
      order: { accountName: 'ASC' },
    });
  }

  findOwned(userId: string, id: string) {
    return this.accounts.findOne({ where: { id, userId, isDeleted: false } });
  }

  async update(userId: string, id: string, patch: AccountPatch, expectedRowVersion: number) {
    try {
      return await this.dataSource.transaction('SERIALIZABLE', async (manager) => {
        // Posting locks this same account row before writing ledger entries. Locking here makes
        // the "no activity" check and a currency/opening-balance change mutually exclusive.
        const account = await manager
          .getRepository(AccountEntity)
          .createQueryBuilder('a')
          .setLock('pessimistic_write')
          .where(
            'a.id = :id AND a.userId = :userId AND a.isDeleted = 0 AND a.rowVersion = :expectedRowVersion',
            { id, userId, expectedRowVersion },
          )
          .getOne();
        if (!account) return null;
        if (patch.currencyCode !== undefined || patch.openingBalance !== undefined) {
          const rows = await manager.query(
            `SELECT CASE WHEN EXISTS (SELECT 1 FROM LedgerEntries WHERE UserId = @0 AND AccountId = @1)
             OR EXISTS (SELECT 1 FROM Transactions WHERE UserId = @0 AND (AccountId = @1 OR DestinationAccountId = @1))
             THEN 1 ELSE 0 END AS Used`,
            [userId, id],
          );
          if (Number(rows[0]?.Used) === 1) return null;
        }
        const result = await manager.getRepository(AccountEntity).update(
          { id, userId, isDeleted: false, rowVersion: expectedRowVersion },
          {
            ...patch,
            updatedAt: new Date(),
            updatedBy: userId,
            rowVersion: () => 'RowVersion + 1',
          },
        );
        if (!result.affected) return null;
        return manager
          .getRepository(AccountEntity)
          .findOne({ where: { id, userId, isDeleted: false } });
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  async hasActivity(userId: string, id: string): Promise<boolean> {
    const rows = await this.accounts.query(
      `SELECT CASE WHEN
         EXISTS (SELECT 1 FROM LedgerEntries WHERE UserId = @0 AND AccountId = @1)
         OR EXISTS (SELECT 1 FROM Transactions WHERE UserId = @0 AND AccountId = @1)
         OR EXISTS (SELECT 1 FROM Transactions WHERE UserId = @0 AND DestinationAccountId = @1)
       THEN 1 ELSE 0 END AS Used`,
      [userId, id],
    );
    return Number(rows[0]?.Used) === 1;
  }

  async getMovementTotals(userId: string, ids: string[]) {
    const totals = new Map<string, MovementTotals>();
    if (ids.length === 0) return totals;
    // CAST to VARCHAR: the driver would otherwise return SUM() as a lossy JS number.
    const rows: { accountId: string; credits: string; debits: string }[] = await this.ledger
      .createQueryBuilder('l')
      .select('l.accountId', 'accountId')
      .addSelect(
        `CAST(SUM(CASE WHEN l.entrySide = 'Credit' THEN l.amount ELSE 0 END) AS VARCHAR(40))`,
        'credits',
      )
      .addSelect(
        `CAST(SUM(CASE WHEN l.entrySide = 'Debit' THEN l.amount ELSE 0 END) AS VARCHAR(40))`,
        'debits',
      )
      .where('l.userId = :userId', { userId })
      .andWhere('l.accountId IN (:...ids)', { ids })
      .groupBy('l.accountId')
      .getRawMany();
    for (const r of rows) totals.set(String(r.accountId), { credits: r.credits, debits: r.debits });
    return totals;
  }

  async deleteIfUnused(userId: string, id: string): Promise<boolean> {
    // One statement: the "no activity" check and the soft delete cannot be interleaved with a posting.
    const result = await this.accounts
      .createQueryBuilder()
      .update(AccountEntity)
      .set({
        isDeleted: true,
        isActive: false,
        updatedAt: new Date(),
        updatedBy: userId,
        rowVersion: () => 'RowVersion + 1',
      })
      .where('Id = :id AND UserId = :userId AND IsDeleted = 0', { id, userId })
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM LedgerEntries WHERE UserId = :userId AND AccountId = :id)',
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM Transactions WHERE UserId = :userId AND AccountId = :id)',
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM Transactions WHERE UserId = :userId AND DestinationAccountId = :id)',
      )
      .execute();
    return (result.affected ?? 0) > 0;
  }
}
