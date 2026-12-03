import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type CategoryType = 'Income' | 'Expense';
export const CATEGORY_TYPES: CategoryType[] = ['Income', 'Expense'];

@Entity('Categories')
export class CategoryEntity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  /** NULL for system categories. */
  @Column({ type: 'bigint', nullable: true }) userId: string | null;
  @Column({ type: 'nvarchar', length: 100 }) name: string;
  @Column({ type: 'varchar', length: 10 }) type: CategoryType;
  @Column({ type: 'nvarchar', length: 50, nullable: true }) icon: string | null;
  @Column({ type: 'varchar', length: 9, nullable: true }) color: string | null;
  @Column({ type: 'bit', default: false }) isSystem: boolean;
  @Column({ type: 'bit', default: true }) isActive: boolean;
  @Column({ type: 'datetime2', default: () => 'SYSUTCDATETIME()', update: false }) createdAt: Date;
  @Column({ type: 'datetime2', nullable: true }) updatedAt: Date | null;
}
