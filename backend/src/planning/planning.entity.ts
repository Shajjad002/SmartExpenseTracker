import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Schema, Types } from 'mongoose';

export type PlanningKind = 'budgets' | 'goals';
export type PlanningRecord = {
  id: string;
  userId: string;
  kind: PlanningKind;
  name: string;
  currency: string;
  target: string;
  saved: string;
  contributionLog?: string | null;
  month: string | null;
  categoryId?: string | null;
  threshold?: number;
  alertTriggeredAt?: Date | null;
  alertReadAt?: Date | null;
  createdAt: Date;
};

@Entity('PlanningItems')
export class PlanningEntity implements PlanningRecord {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' }) id: string;
  @Column({ type: 'bigint' }) userId: string;
  @Column({ type: 'varchar', length: 10 }) kind: PlanningKind;
  @Column({ type: 'nvarchar', length: 100 }) name: string;
  @Column({ type: 'varchar', length: 3 }) currency: string;
  @Column({ type: 'varchar', length: 24 }) target: string;
  @Column({ type: 'varchar', length: 24 }) saved: string;
  @Column({ type: 'nvarchar', length: 'MAX', nullable: true }) contributionLog: string | null;
  @Column({ type: 'varchar', length: 7, nullable: true }) month: string | null;
  @Column({ type: 'bigint', nullable: true }) categoryId: string | null;
  @Column({ type: 'int', default: 80 }) threshold: number;
  @Column({ type: 'datetime2', nullable: true }) alertTriggeredAt: Date | null;
  @Column({ type: 'datetime2', nullable: true }) alertReadAt: Date | null;
  @Column({ type: 'datetime2' }) createdAt: Date;
}

export const PLANNING_MODEL = 'PlanningItem';
export const PlanningSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, index: true },
    kind: { type: String, required: true, enum: ['budgets', 'goals'] },
    name: { type: String, required: true },
    currency: { type: String, required: true },
    target: { type: String, required: true },
    saved: { type: String, required: true },
    contributionLog: { type: String, default: null },
    month: { type: String, default: null },
    categoryId: { type: String, default: null },
    threshold: { type: Number, default: 80 },
    alertTriggeredAt: { type: Date, default: null },
    alertReadAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'planning_items', versionKey: false },
);
