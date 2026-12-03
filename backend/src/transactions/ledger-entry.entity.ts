import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type EntrySide = 'Debit' | 'Credit';

/**
 * Immutable posting. Convention (documented in docs/ADR-002): for every account type a
 * Credit INCREASES the account's balance and a Debit DECREASES it (signed cash-movement model).
 * Corrections are new entries with ReversalOfEntryId set; rows are never updated or deleted
 * (enforced by a database trigger).
 */
@Entity('LedgerEntries')
export class LedgerEntryEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  @Column({ type: 'bigint' }) transactionId: string;
  @Column({ type: 'bigint' }) accountId: string;
  @Column({ type: 'varchar', length: 6 }) entrySide: EntrySide;
  @Column({ type: 'decimal', precision: 19, scale: 4 }) amount: string;
  @Column({ type: 'char', length: 3 }) currencyCode: string;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()' }) postedAt: Date;
  @Column({ type: 'bigint', nullable: true }) reversalOfEntryId: string | null;
  @Column({ type: 'nvarchar', length: 100 }) idempotencyKey: string;
}
