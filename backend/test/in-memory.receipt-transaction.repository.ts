import { NotFoundException } from '@nestjs/common';
import { TransactionEntity } from '../src/transactions/transaction.entity';
import {
  CreateTransactionDto,
  ListTransactionsQuery,
  UpdateTransactionDto,
} from '../src/transactions/transactions.dto';
import {
  ITransactionRepository,
  UpdatedTransaction,
} from '../src/transactions/transaction.repository';

export class InMemoryReceiptTransactionRepository implements ITransactionRepository {
  readonly rows = new Map<string, TransactionEntity>();
  private sequence = 9000;

  seed(userId: string) {
    const transaction = Object.assign(new TransactionEntity(), {
      id: String(++this.sequence),
      userId,
      receiptStorageKey: null,
      receiptContentType: null,
      receiptFileName: null,
    });
    this.rows.set(transaction.id, transaction);
    return transaction;
  }

  async get(userId: string, id: string) {
    const transaction = this.rows.get(id);
    if (!transaction || transaction.userId !== userId)
      throw new NotFoundException('Transaction not found.');
    return { ...transaction, ledgerEntries: [] };
  }

  async attachReceipt(
    userId: string,
    id: string,
    receipt: { storageKey: string; contentType: string; fileName: string },
  ) {
    await this.get(userId, id);
    const transaction = this.rows.get(id)!;
    Object.assign(transaction, {
      receiptStorageKey: receipt.storageKey,
      receiptContentType: receipt.contentType,
      receiptFileName: receipt.fileName,
    });
    return { ...transaction };
  }

  async list(_userId: string, _query: ListTransactionsQuery) {
    return { items: [], page: 1, pageSize: 20, total: 0 };
  }

  async create(_userId: string, _dto: CreateTransactionDto): Promise<TransactionEntity> {
    throw new Error('Not implemented by receipt test repository.');
  }

  async update(
    _userId: string,
    _id: string,
    _dto: UpdateTransactionDto,
  ): Promise<UpdatedTransaction> {
    throw new Error('Not implemented by receipt test repository.');
  }

  async void(_userId: string, _id: string): Promise<TransactionEntity> {
    throw new Error('Not implemented by receipt test repository.');
  }

  async countAllForAdmin() {
    return this.rows.size;
  }
}
