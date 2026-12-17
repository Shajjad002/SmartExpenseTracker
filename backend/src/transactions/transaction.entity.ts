import { Column, Entity, PrimaryGeneratedColumn, VersionColumn } from 'typeorm';

export type TransactionType = 'Income' | 'Expense' | 'Transfer';
export type TransactionStatus = 'Posted' | 'Voided';

/** Business record. Amounts are always positive; the type determines direction. */
@Entity('Transactions')
export class TransactionEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  /** Source account (expense/transfer) or destination account (income). */
  @Column({ type: 'bigint' }) accountId: string;
  /** Transfers only. */
  @Column({ type: 'bigint', nullable: true }) destinationAccountId: string | null;
  @Column({ type: 'bigint', nullable: true }) categoryId: string | null;
  @Column({ type: 'varchar', length: 10 }) transactionType: TransactionType;
  @Column({ type: 'decimal', precision: 19, scale: 4 }) amount: string;
  @Column({ type: 'char', length: 3 }) currencyCode: string;
  /** Cross-currency transfers: amount credited to the destination account. */
  @Column({ type: 'decimal', precision: 19, scale: 4, nullable: true }) destinationAmount:
    string | null;
  @Column({ type: 'decimal', precision: 19, scale: 8, nullable: true }) exchangeRate: string | null;
  @Column({ type: 'datetime2', nullable: true }) exchangeRateAt: Date | null;
  @Column({ type: 'datetime2' }) transactionDate: Date;
  @Column({ type: 'nvarchar', length: 500, nullable: true }) description: string | null;
  @Column({ type: 'nvarchar', length: 100, nullable: true }) referenceNumber: string | null;
  @Column({ type: 'varchar', length: 64, nullable: true }) receiptStorageKey: string | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) receiptContentType: string | null;
  @Column({ type: 'nvarchar', length: 160, nullable: true }) receiptFileName: string | null;
  @Column({ type: 'varchar', length: 10, default: 'Posted' }) status: TransactionStatus;
  @Column({ type: 'nvarchar', length: 100, nullable: true }) idempotencyKey: string | null;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
  @Column({ type: 'bigint', nullable: true }) createdBy: string | null;
  @Column({ type: 'datetime2', nullable: true }) updatedAt: Date | null;
  @Column({ type: 'bigint', nullable: true }) updatedBy: string | null;
  @Column({ type: 'bit', default: false }) isDeleted: boolean;
  @VersionColumn() rowVersion: number;
}
