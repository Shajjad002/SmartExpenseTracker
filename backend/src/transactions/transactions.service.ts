import { DashboardController } from '../planning/dashboard.controller';
import { Inject, Injectable, NotFoundException, Optional, Logger } from '@nestjs/common';
import { ITransactionRepository, TRANSACTION_REPOSITORY } from './transaction.repository';
import {
  CreateTransactionDto,
  ListTransactionsQuery,
  UpdateTransactionDto,
} from './transactions.dto';
import { ReceiptStorageService, ReceiptUploadFile } from './receipt-storage.service';

@Injectable()
export class TransactionsService {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly repo: ITransactionRepository,
    private readonly receipts: ReceiptStorageService,
    @Optional() private readonly dashboard?: DashboardController,
  ) {}

  list(userId: string, query: ListTransactionsQuery) {
    return this.repo.list(userId, query);
  }

  get(userId: string, id: string) {
    return this.repo.get(userId, id);
  }

  private async checkBudgets(userId: string, date: Date | string) {
    if (!this.dashboard) return;
    try {
      await this.dashboard.summary(
        { userId } as Parameters<DashboardController['summary']>[0],
        new Date(date).toISOString().slice(0, 7),
      );
    } catch {
      Logger.warn(
        'Budget alert evaluation failed; it will retry when the dashboard is opened.',
        TransactionsService.name,
      );
    }
  }

  async create(userId: string, dto: CreateTransactionDto) {
    const result = await this.repo.create(userId, dto);
    await this.checkBudgets(userId, result.transactionDate);
    return result;
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    const previous = await this.repo.get(userId, id);
    const result = await this.repo.update(userId, id, dto);
    await this.checkBudgets(userId, previous.transactionDate);
    if (new Date(previous.transactionDate).getTime() !== new Date(result.transactionDate).getTime())
      await this.checkBudgets(userId, result.transactionDate);
    return result;
  }

  void(userId: string, id: string) {
    return this.repo.void(userId, id);
  }

  async attachReceipt(userId: string, id: string, file: ReceiptUploadFile) {
    const current = await this.repo.get(userId, id);
    const receipt = await this.receipts.save(file);
    let updated;
    try {
      updated = await this.repo.attachReceipt(userId, id, receipt);
    } catch (error) {
      await this.receipts.remove(receipt.storageKey);
      throw error;
    }
    if (current.receiptStorageKey)
      await this.receipts.remove(current.receiptStorageKey).catch(() => undefined);
    return {
      transactionId: updated.id,
      fileName: updated.receiptFileName,
      contentType: updated.receiptContentType,
    };
  }

  async getReceipt(userId: string, id: string) {
    const transaction = await this.repo.get(userId, id);
    if (
      !transaction.receiptStorageKey ||
      !transaction.receiptContentType ||
      !transaction.receiptFileName
    )
      throw new NotFoundException('This transaction has no receipt.');
    return this.receipts.read(
      transaction.receiptStorageKey,
      transaction.receiptContentType,
      transaction.receiptFileName,
    );
  }
}

