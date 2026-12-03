import { Column, Entity, PrimaryGeneratedColumn, VersionColumn } from 'typeorm';

export type AccountType = 'Cash' | 'Bank' | 'Wallet' | 'CreditCard';
export const ACCOUNT_TYPES: AccountType[] = ['Cash', 'Bank', 'Wallet', 'CreditCard'];

/** The mssql driver hands DECIMAL back as a JS number; keep money as an exact 4-dp string. */
const decimalString = {
  to: (value: string) => value,
  from: (value: string | number | null) =>
    value === null || value === undefined ? value : Number(value).toFixed(4),
};

@Entity('Accounts')
export class AccountEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  @Column({ type: 'nvarchar', length: 120 }) accountName: string;
  @Column({ type: 'varchar', length: 20 }) accountType: AccountType;
  @Column({ type: 'char', length: 3 }) currencyCode: string;
  @Column({ type: 'decimal', precision: 19, scale: 4, default: 0, transformer: decimalString })
  openingBalance: string;
  @Column({ type: 'bit', default: true }) isActive: boolean;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
  @Column({ type: 'bigint', nullable: true }) createdBy: string | null;
  @Column({ type: 'datetime2', nullable: true }) updatedAt: Date | null;
  @Column({ type: 'bigint', nullable: true }) updatedBy: string | null;
  @Column({ type: 'bit', default: false }) isDeleted: boolean;
  /** Optimistic concurrency token (incremented by TypeORM on every update). */
  @VersionColumn() rowVersion: number;
}
