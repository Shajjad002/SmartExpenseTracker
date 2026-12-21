import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import type { AccountEntity } from '../../accounts/account.entity';
import {
  AccountPatch,
  IAccountRepository,
  MovementTotals,
  NewAccount,
} from '../../accounts/account.repository';
import { normalizeDecimal } from '../../common/decimal.util';
import { DuplicateNameError, isUniqueViolation } from '../../common/persistence-errors';
import { toAccount } from './mappers';
import { toObjectId } from './mongo.util';
import {
  AccountDoc,
  AccountDocument,
  LedgerEntryDoc,
  LedgerEntryDocument,
  TransactionDoc,
  TransactionDocument,
} from './schemas';

@Injectable()
export class MongoAccountRepository implements IAccountRepository {
  constructor(
    @InjectModel(AccountDoc.name) private readonly accounts: Model<AccountDocument>,
    @InjectModel(LedgerEntryDoc.name) private readonly ledger: Model<LedgerEntryDocument>,
    @InjectModel(TransactionDoc.name) private readonly transactions: Model<TransactionDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async create(data: NewAccount): Promise<AccountEntity> {
    const uid = toObjectId(data.userId);
    if (!uid) throw new Error('Invalid userId');
    try {
      const created = await this.accounts.create({
        ...data,
        userId: uid,
        openingBalance: normalizeDecimal(data.openingBalance),
        createdBy: uid,
        createdAt: new Date(),
        rowVersion: 1,
      });
      return toAccount(created.toObject());
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  async list(userId: string, opts: { includeArchived: boolean }): Promise<AccountEntity[]> {
    const uid = toObjectId(userId);
    if (!uid) return [];
    const filter = opts.includeArchived
      ? { userId: uid, isDeleted: false }
      : { userId: uid, isDeleted: false, isActive: true };
    const docs = await this.accounts.find(filter).sort({ accountName: 1 }).lean().exec();
    return docs.map(toAccount);
  }

  async findOwned(userId: string, id: string): Promise<AccountEntity | null> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return null;
    const doc = await this.accounts
      .findOne({ _id: oid, userId: uid, isDeleted: false })
      .lean()
      .exec();
    return doc ? toAccount(doc) : null;
  }

  async update(
    userId: string,
    id: string,
    patch: AccountPatch,
    expectedRowVersion: number,
  ): Promise<AccountEntity | null> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return null;

    const session = await this.connection.startSession();
    try {
      let updated: AccountEntity | null = null;
      await session.withTransaction(async () => {
        const existing = await this.accounts
          .findOne({ _id: oid, userId: uid, isDeleted: false, rowVersion: expectedRowVersion })
          .session(session)
          .lean()
          .exec();
        if (!existing) return;

        if (patch.currencyCode !== undefined || patch.openingBalance !== undefined) {
          if (await this.accountUsed(uid, oid, session)) return;
        }

        const setPatch: Record<string, unknown> = {
          ...patch,
          updatedAt: new Date(),
          updatedBy: uid,
        };
        if (patch.openingBalance !== undefined) {
          setPatch.openingBalance = normalizeDecimal(patch.openingBalance);
        }

        const doc = await this.accounts
          .findOneAndUpdate(
            { _id: oid, userId: uid, isDeleted: false, rowVersion: expectedRowVersion },
            { $set: setPatch, $inc: { rowVersion: 1 } },
            { new: true, session },
          )
          .lean()
          .exec();
        if (doc) updated = toAccount(doc);
      });
      return updated;
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    } finally {
      await session.endSession();
    }
  }

  async hasActivity(userId: string, id: string): Promise<boolean> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return false;
    return this.accountUsed(uid, oid);
  }

  async getMovementTotals(userId: string, ids: string[]): Promise<Map<string, MovementTotals>> {
    const totals = new Map<string, MovementTotals>();
    const uid = toObjectId(userId);
    const oids = ids.map((id) => toObjectId(id)).filter((v): v is Types.ObjectId => v !== null);
    if (!uid || oids.length === 0) return totals;

    // Summed inside MongoDB so ledger rows never travel to Node. Amounts are stored as strings;
    // $toDecimal gives exact Decimal128 arithmetic (34 digits, ample for DECIMAL(19,4)).
    const sumSide = (side: 'Credit' | 'Debit') => ({
      $sum: {
        $cond: [{ $eq: ['$entrySide', side] }, { $toDecimal: '$amount' }, { $toDecimal: '0' }],
      },
    });
    const rows = await this.ledger
      .aggregate<{ _id: Types.ObjectId; credits: string; debits: string }>([
        { $match: { userId: uid, accountId: { $in: oids } } },
        { $group: { _id: '$accountId', credits: sumSide('Credit'), debits: sumSide('Debit') } },
        { $project: { credits: { $toString: '$credits' }, debits: { $toString: '$debits' } } },
      ])
      .exec();

    for (const row of rows) {
      totals.set(String(row._id), {
        credits: normalizeDecimal(row.credits),
        debits: normalizeDecimal(row.debits),
      });
    }
    return totals;
  }

  async deleteIfUnused(userId: string, id: string): Promise<boolean> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return false;

    const session = await this.connection.startSession();
    try {
      let deleted = false;
      await session.withTransaction(async () => {
        if (await this.accountUsed(uid, oid, session)) return;
        const res = await this.accounts
          .updateOne(
            { _id: oid, userId: uid, isDeleted: false },
            {
              $set: {
                isDeleted: true,
                isActive: false,
                updatedAt: new Date(),
                updatedBy: uid,
              },
              $inc: { rowVersion: 1 },
            },
            { session },
          )
          .exec();
        deleted = res.modifiedCount > 0;
      });
      return deleted;
    } finally {
      await session.endSession();
    }
  }

  private async accountUsed(
    uid: Types.ObjectId,
    oid: Types.ObjectId,
    session?: ClientSession,
  ): Promise<boolean> {
    const ledgerHit = await this.ledger
      .exists({ userId: uid, accountId: oid })
      .session(session ?? null)
      .exec();
    if (ledgerHit) return true;
    const txHit = await this.transactions
      .exists({ userId: uid, $or: [{ accountId: oid }, { destinationAccountId: oid }] })
      .session(session ?? null)
      .exec();
    return Boolean(txHit);
  }
}
