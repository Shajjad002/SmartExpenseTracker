import type { LedgerEntryEntity } from './ledger-entry.entity';
import type { TransactionEntity } from './transaction.entity';
import type {
  CreateTransactionDto,
  ListTransactionsQuery,
  UpdateTransactionDto,
} from './transactions.dto';

export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY');

export type TransactionWithLedger = TransactionEntity & { ledgerEntries: LedgerEntryEntity[] };
export type UpdatedTransaction = TransactionEntity & { supersedesTransactionId: string };

export interface ITransactionRepository {
  list(
    userId: string,
    query: ListTransactionsQuery,
  ): Promise<{ items: TransactionEntity[]; page: number; pageSize: number; total: number }>;
  get(userId: string, id: string): Promise<TransactionWithLedger>;
  create(userId: string, dto: CreateTransactionDto): Promise<TransactionEntity>;
  update(userId: string, id: string, dto: UpdateTransactionDto): Promise<UpdatedTransaction>;
  void(userId: string, id: string): Promise<TransactionEntity>;
  attachReceipt(
    userId: string,
    id: string,
    receipt: { storageKey: string; contentType: string; fileName: string },
  ): Promise<TransactionEntity>;
  countAllForAdmin(): Promise<number>;
}
