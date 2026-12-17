import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, QueryFilter, Types } from 'mongoose';
import type { AccountEntity } from '../../accounts/account.entity';
import { normalizeDecimal, toScaled } from '../../common/decimal.util';
import { isUniqueViolation } from '../../common/persistence-errors';
import type { TransactionEntity } from '../../transactions/transaction.entity';
import {
  ITransactionRepository,
  TransactionWithLedger,
  UpdatedTransaction,
} from '../../transactions/transaction.repository';
import { assertTransaction } from '../../transactions/transaction.rules';
import type {
  CreateTransactionDto,
  ListTransactionsQuery,
  UpdateTransactionDto,
} from '../../transactions/transactions.dto';
import { toAccount, toLedgerEntry, toTransaction } from './mappers';
import { escapeRegex, toObjectId } from './mongo.util';
import {
  AccountDoc,
  AccountDocument,
  CategoryDoc,
  CategoryDocument,
  LedgerEntryDoc,
  LedgerEntryDocument,
  TransactionDoc,
  TransactionDocument,
} from './schemas';

@Injectable()
export class MongoTransactionRepository implements ITransactionRepository {
  constructor(
    @InjectModel(TransactionDoc.name) private readonly transactions: Model<TransactionDocument>,
    @InjectModel(LedgerEntryDoc.name) private readonly ledger: Model<LedgerEntryDocument>,
    @InjectModel(AccountDoc.name) private readonly accounts: Model<AccountDocument>,
    @InjectModel(CategoryDoc.name) private readonly categories: Model<CategoryDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async list(userId: string, query: ListTransactionsQuery) {
    const uid = toObjectId(userId);
    if (!uid) return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };

    const andParts: QueryFilter<TransactionDocument>[] = [{ userId: uid, isDeleted: false }];
    if (query.transactionType) {
      andParts.push({
        transactionType: query.transactionType as TransactionEntity['transactionType'],
      });
    }
    if (query.accountId) {
      const aid = toObjectId(query.accountId);
      if (!aid) return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };
      andParts.push({ $or: [{ accountId: aid }, { destinationAccountId: aid }] });
    }
    if (query.categoryId) {
      const cid = toObjectId(query.categoryId);
      if (!cid) return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };
      andParts.push({ categoryId: cid });
    }
    if (query.search) {
      const re = new RegExp(escapeRegex(query.search), 'i');
      andParts.push({ $or: [{ description: re }, { referenceNumber: re }] });
    }
    if (query.from || query.to) {
      const dateFilter: { $gte?: Date; $lt?: Date } = {};
      if (query.from) dateFilter.$gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        end.setUTCDate(end.getUTCDate() + 1);
        dateFilter.$lt = end;
      }
      andParts.push({ transactionDate: dateFilter });
    }

    const filter: QueryFilter<TransactionDocument> =
      andParts.length === 1 ? andParts[0] : { $and: andParts };

    const [docs, total] = await Promise.all([
      this.transactions
        .find(filter)
        .sort({ transactionDate: -1, _id: -1 })
        .skip((query.page - 1) * query.pageSize)
        .limit(query.pageSize)
        .lean()
        .exec(),
      this.transactions.countDocuments(filter).exec(),
    ]);

    return { items: docs.map(toTransaction), page: query.page, pageSize: query.pageSize, total };
  }

  async get(userId: string, id: string): Promise<TransactionWithLedger> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) throw new NotFoundException('Transaction not found.');

    const doc = await this.transactions
      .findOne({ _id: oid, userId: uid, isDeleted: false })
      .lean()
      .exec();
    if (!doc) throw new NotFoundException('Transaction not found.');

    const entries = await this.ledger
      .find({ userId: uid, transactionId: oid })
      .sort({ _id: 1 })
      .lean()
      .exec();

    return { ...toTransaction(doc), ledgerEntries: entries.map(toLedgerEntry) };
  }

  async create(userId: string, dto: CreateTransactionDto): Promise<TransactionEntity> {
    const uid = toObjectId(userId);
    if (!uid) throw new BadRequestException('Invalid user.');

    const session = await this.connection.startSession();
    try {
      let created: TransactionEntity | null = null;
      await session.withTransaction(async () => {
        if (dto.idempotencyKey) {
          const prior = await this.transactions
            .findOne({ userId: uid, idempotencyKey: dto.idempotencyKey })
            .session(session)
            .lean()
            .exec();
          if (prior) {
            created = toTransaction(prior);
            return;
          }
        }
        created = await this.createWithin(session, uid, dto);
      });
      return created!;
    } catch (error: unknown) {
      if (dto.idempotencyKey && isUniqueViolation(error)) {
        const prior = await this.transactions
          .findOne({ userId: uid, idempotencyKey: dto.idempotencyKey })
          .lean()
          .exec();
        if (prior) return toTransaction(prior);
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto): Promise<UpdatedTransaction> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) throw new NotFoundException('Transaction not found.');

    const session = await this.connection.startSession();
    try {
      let result: UpdatedTransaction | null = null;
      await session.withTransaction(async () => {
        const current = await this.transactions
          .findOne({ _id: oid, userId: uid, isDeleted: false })
          .session(session)
          .lean()
          .exec();
        if (!current) throw new NotFoundException('Transaction not found.');
        if (current.status !== 'Posted') {
          throw new ConflictException('Voided transactions cannot be edited.');
        }
        if (current.rowVersion !== dto.rowVersion) {
          throw new ConflictException('This transaction changed elsewhere. Reload and try again.');
        }

        const entries = await this.ledger
          .find({ userId: uid, transactionId: oid })
          .sort({ _id: 1 })
          .session(session)
          .lean()
          .exec();
        await this.reverse(session, uid, oid, entries, `edit:${id}:${current.rowVersion}`);

        const voided = await this.transactions
          .findOneAndUpdate(
            {
              _id: oid,
              userId: uid,
              isDeleted: false,
              status: 'Posted',
              rowVersion: current.rowVersion,
            },
            {
              $set: {
                status: 'Voided',
                updatedAt: new Date(),
                updatedBy: uid,
                receiptStorageKey: null,
                receiptContentType: null,
                receiptFileName: null,
              },
              $inc: { rowVersion: 1 },
            },
            { new: true, session },
          )
          .lean()
          .exec();
        if (!voided) {
          throw new ConflictException('This transaction changed elsewhere. Reload and try again.');
        }

        const { rowVersion: _version, idempotencyKey: _key, ...replacement } = dto;
        let created = await this.createWithin(session, uid, replacement);
        if (current.receiptStorageKey) {
          await this.transactions
            .updateOne(
              { _id: toObjectId(created.id), userId: uid },
              {
                $set: {
                  receiptStorageKey: current.receiptStorageKey,
                  receiptContentType: current.receiptContentType,
                  receiptFileName: current.receiptFileName,
                },
              },
              { session },
            )
            .exec();
          created = {
            ...created,
            receiptStorageKey: current.receiptStorageKey,
            receiptContentType: current.receiptContentType,
            receiptFileName: current.receiptFileName,
          };
        }
        result = { ...created, supersedesTransactionId: id };
      });
      return result!;
    } finally {
      await session.endSession();
    }
  }

  async void(userId: string, id: string): Promise<TransactionEntity> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) throw new NotFoundException('Transaction not found.');

    const session = await this.connection.startSession();
    try {
      let result: TransactionEntity | null = null;
      await session.withTransaction(async () => {
        const tx = await this.transactions
          .findOne({ _id: oid, userId: uid, isDeleted: false })
          .session(session)
          .lean()
          .exec();
        if (!tx) throw new NotFoundException('Transaction not found.');
        if (tx.status === 'Voided') {
          result = toTransaction(tx);
          return;
        }

        const entries = await this.ledger
          .find({ userId: uid, transactionId: oid })
          .sort({ _id: 1 })
          .session(session)
          .lean()
          .exec();
        await this.reverse(session, uid, oid, entries, `void:${id}`);

        const updated = await this.transactions
          .findOneAndUpdate(
            {
              _id: oid,
              userId: uid,
              isDeleted: false,
              status: 'Posted',
              rowVersion: tx.rowVersion,
            },
            {
              $set: { status: 'Voided', updatedAt: new Date(), updatedBy: uid },
              $inc: { rowVersion: 1 },
            },
            { new: true, session },
          )
          .lean()
          .exec();
        if (!updated) {
          throw new ConflictException('This transaction changed elsewhere. Reload and try again.');
        }
        result = toTransaction(updated);
      });
      return result!;
    } finally {
      await session.endSession();
    }
  }

  async attachReceipt(
    userId: string,
    id: string,
    receipt: { storageKey: string; contentType: string; fileName: string },
  ): Promise<TransactionEntity> {
    const uid = toObjectId(userId);
    const tid = toObjectId(id);
    if (!uid || !tid) throw new NotFoundException('Transaction not found.');
    const updated = await this.transactions
      .findOneAndUpdate(
        { _id: tid, userId: uid, isDeleted: false, status: 'Posted' },
        {
          $set: {
            receiptStorageKey: receipt.storageKey,
            receiptContentType: receipt.contentType,
            receiptFileName: receipt.fileName,
            updatedAt: new Date(),
            updatedBy: uid,
          },
        },
        { new: true },
      )
      .lean()
      .exec();
    if (updated) return toTransaction(updated);
    const existing = await this.transactions
      .findOne({ _id: tid, userId: uid, isDeleted: false })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Transaction not found.');
    throw new ConflictException('Receipts can only be attached to posted transactions.');
  }

  countAllForAdmin() {
    return this.transactions.countDocuments({ isDeleted: false }).exec();
  }

  private async createWithin(
    session: ClientSession,
    uid: Types.ObjectId,
    dto: CreateTransactionDto,
  ): Promise<TransactionEntity> {
    const [source, destination] = await this.loadAccounts(
      session,
      uid,
      dto.accountId,
      dto.destinationAccountId,
    );
    assertTransaction(dto, source, destination);
    await this.assertCategory(session, uid, dto);

    const amount = normalizeDecimal(dto.amount);
    if (toScaled(amount) <= 0n) throw new BadRequestException('amount must be greater than zero.');
    const destinationAmount =
      dto.transactionType === 'Transfer'
        ? normalizeDecimal(dto.destinationAmount ?? dto.amount)
        : null;

    const categoryOid = dto.categoryId ? toObjectId(dto.categoryId) : null;
    const [txDoc] = await this.transactions.create(
      [
        {
          userId: uid,
          accountId: new Types.ObjectId(source.id),
          destinationAccountId: destination ? new Types.ObjectId(destination.id) : null,
          categoryId: categoryOid,
          transactionType: dto.transactionType,
          amount,
          currencyCode: source.currencyCode,
          destinationAmount,
          exchangeRate: dto.exchangeRate ?? null,
          exchangeRateAt: dto.exchangeRate ? new Date() : null,
          transactionDate: new Date(dto.transactionDate),
          description: dto.description ?? null,
          referenceNumber: dto.referenceNumber ?? null,
          status: 'Posted',
          idempotencyKey: dto.idempotencyKey ?? null,
          createdAt: new Date(),
          createdBy: uid,
          rowVersion: 1,
        },
      ],
      { session },
    );

    const tx = toTransaction(txDoc.toObject());
    await this.post(
      session,
      uid,
      txDoc._id,
      tx.transactionType,
      source,
      destination,
      amount,
      destinationAmount,
      dto.idempotencyKey ?? `tx:${tx.id}`,
    );
    return tx;
  }

  private async loadAccounts(
    session: ClientSession,
    uid: Types.ObjectId,
    sourceId: string,
    destinationId?: string,
  ): Promise<readonly [AccountEntity, AccountEntity | undefined]> {
    const sourceOid = toObjectId(sourceId);
    const destOid = destinationId ? toObjectId(destinationId) : null;
    if (!sourceOid || (destinationId && !destOid)) {
      throw new BadRequestException('Choose active accounts that belong to your profile.');
    }
    const oids = destOid ? [sourceOid, destOid] : [sourceOid];
    const rows = await this.accounts
      .find({ userId: uid, isDeleted: false, isActive: true, _id: { $in: oids } })
      .session(session)
      .lean()
      .exec();

    const mapped = rows.map(toAccount);
    const source = mapped.find((a) => a.id === sourceId);
    const destination = destinationId ? mapped.find((a) => a.id === destinationId) : undefined;
    if (!source || (destinationId && !destination)) {
      throw new BadRequestException('Choose active accounts that belong to your profile.');
    }
    return [source, destination] as const;
  }

  private async assertCategory(
    session: ClientSession,
    uid: Types.ObjectId,
    dto: CreateTransactionDto,
  ): Promise<void> {
    if (!dto.categoryId) return;
    const cid = toObjectId(dto.categoryId);
    if (!cid) {
      throw new BadRequestException('Choose an active category that belongs to your profile.');
    }
    const category = await this.categories
      .findOne({ _id: cid, isActive: true, $or: [{ isSystem: true }, { userId: uid }] })
      .session(session)
      .lean()
      .exec();
    if (!category) {
      throw new BadRequestException('Choose an active category that belongs to your profile.');
    }
    if (category.type !== dto.transactionType && dto.transactionType !== 'Transfer') {
      throw new BadRequestException('Category type must match the transaction type.');
    }
    if (dto.transactionType === 'Transfer') {
      throw new BadRequestException('Transfers cannot have a category.');
    }
  }

  private async post(
    session: ClientSession,
    uid: Types.ObjectId,
    txId: Types.ObjectId,
    transactionType: TransactionEntity['transactionType'],
    source: AccountEntity,
    destination: AccountEntity | undefined,
    amount: string,
    destAmount: string | null,
    key: string,
  ): Promise<void> {
    const now = new Date();
    const docs =
      transactionType === 'Income'
        ? [
            {
              userId: uid,
              transactionId: txId,
              accountId: new Types.ObjectId(source.id),
              entrySide: 'Credit' as const,
              amount,
              currencyCode: source.currencyCode,
              postedAt: now,
              reversalOfEntryId: null,
              idempotencyKey: `${key}:credit`,
            },
          ]
        : transactionType === 'Expense'
          ? [
              {
                userId: uid,
                transactionId: txId,
                accountId: new Types.ObjectId(source.id),
                entrySide: 'Debit' as const,
                amount,
                currencyCode: source.currencyCode,
                postedAt: now,
                reversalOfEntryId: null,
                idempotencyKey: `${key}:debit`,
              },
            ]
          : [
              {
                userId: uid,
                transactionId: txId,
                accountId: new Types.ObjectId(source.id),
                entrySide: 'Debit' as const,
                amount,
                currencyCode: source.currencyCode,
                postedAt: now,
                reversalOfEntryId: null,
                idempotencyKey: `${key}:debit`,
              },
              {
                userId: uid,
                transactionId: txId,
                accountId: new Types.ObjectId(destination!.id),
                entrySide: 'Credit' as const,
                amount: destAmount!,
                currencyCode: destination!.currencyCode,
                postedAt: now,
                reversalOfEntryId: null,
                idempotencyKey: `${key}:credit`,
              },
            ];
    await this.ledger.create(docs, { session, ordered: true });
  }

  private async reverse(
    session: ClientSession,
    uid: Types.ObjectId,
    txId: Types.ObjectId,
    entries: (LedgerEntryDoc & { _id: Types.ObjectId })[],
    key: string,
  ): Promise<void> {
    const originals = entries.filter((e) => !e.reversalOfEntryId);
    if (originals.length === 0) return;
    const now = new Date();
    await this.ledger.create(
      originals.map((entry) => ({
        userId: uid,
        transactionId: txId,
        accountId: entry.accountId,
        entrySide: entry.entrySide === 'Credit' ? ('Debit' as const) : ('Credit' as const),
        amount: entry.amount,
        currencyCode: entry.currencyCode,
        postedAt: now,
        reversalOfEntryId: entry._id,
        idempotencyKey: `${key}:${String(entry._id)}`,
      })),
      { session, ordered: true },
    );
  }
}
