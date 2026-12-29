import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { fromScaled, toScaled } from '../common/decimal.util';
import { InjectModel } from '@nestjs/mongoose';
import { InjectRepository } from '@nestjs/typeorm';
import { Model, Types } from 'mongoose';
import { IsNull, Not, Repository } from 'typeorm';
import { PLANNING_MODEL, PlanningEntity, PlanningKind, PlanningRecord } from './planning.entity';

export const PLANNING_REPOSITORY = Symbol('PLANNING_REPOSITORY');
type NewItem = Omit<PlanningRecord, 'id' | 'createdAt'>;
type Patch = Partial<
  Pick<PlanningRecord, 'name' | 'target' | 'saved' | 'month' | 'categoryId' | 'threshold'>
>;
export type GoalContribution = { id: string; amount: string; createdAt: string };

function addContribution(current: PlanningRecord, entry: GoalContribution) {
  const entries: GoalContribution[] = JSON.parse(current.contributionLog ?? '[]');
  const existing = entries.find((item) => item.id === entry.id);
  if (existing) {
    if (toScaled(existing.amount) !== toScaled(entry.amount))
      throw new ConflictException('Contribution key was used with a different amount.');
    return null;
  }
  const saved = fromScaled(toScaled(current.saved) + toScaled(entry.amount));
  if (saved.split('.')[0].length > 15)
    throw new ConflictException('Goal balance exceeds the supported limit.');
  return { saved, contributionLog: JSON.stringify([...entries, entry]) };
}
export interface PlanningRepository {
  list(userId: string, kind: PlanningKind): Promise<PlanningRecord[]>;
  create(item: NewItem): Promise<PlanningRecord>;
  contribute(userId: string, id: string, entry: GoalContribution): Promise<PlanningRecord>;
  update(
    userId: string,
    kind: PlanningKind,
    id: string,
    patch: Patch,
  ): Promise<PlanningRecord | null>;
  claimAlert(userId: string, id: string): Promise<void>;
  readAlert(userId: string, id: string): Promise<boolean>;
  remove(userId: string, kind: PlanningKind, id: string): Promise<boolean>;
}

@Injectable()
export class SqlPlanningRepository implements PlanningRepository {
  constructor(
    @InjectRepository(PlanningEntity) private readonly items: Repository<PlanningEntity>,
  ) {}
  list(userId: string, kind: PlanningKind) {
    return this.items.find({ where: { userId, kind }, order: { createdAt: 'DESC', id: 'DESC' } });
  }
  create(item: NewItem) {
    return this.items.save(this.items.create({ ...item, createdAt: new Date() }));
  }
  async contribute(userId: string, id: string, entry: GoalContribution) {
    const where = { userId, kind: 'goals' as const, id };
    for (let attempt = 0; attempt < 10; attempt++) {
      const current = await this.items.findOneBy(where);
      if (!current) throw new NotFoundException('Goal not found.');
      const changes = addContribution(current, entry);
      if (!changes) return current;
      const result = await this.items.update({ ...where, saved: current.saved }, changes);
      if (result.affected) return { ...current, ...changes };
    }
    throw new ConflictException('Goal changed. Retry the contribution.');
  }
  async update(userId: string, kind: PlanningKind, id: string, patch: Patch) {
    const where = { userId, kind, id };
    const current = await this.items.findOneBy(where);
    if (!current) return null;
    const reset =
      patch.month !== undefined && patch.month !== current.month
        ? { alertTriggeredAt: null, alertReadAt: null }
        : {};
    await this.items.update(where, { ...patch, ...reset });
    return this.items.findOneBy(where);
  }
  async claimAlert(userId: string, id: string) {
    await this.items.update(
      { userId, kind: 'budgets', id, alertTriggeredAt: IsNull() },
      { alertTriggeredAt: new Date() },
    );
  }
  async readAlert(userId: string, id: string) {
    const result = await this.items.update(
      { userId, kind: 'budgets', id, alertTriggeredAt: Not(IsNull()), alertReadAt: IsNull() },
      { alertReadAt: new Date() },
    );
    return Boolean(result.affected);
  }
  async remove(userId: string, kind: PlanningKind, id: string) {
    return Boolean((await this.items.delete({ userId, kind, id })).affected);
  }
}

@Injectable()
export class MongoPlanningRepository implements PlanningRepository {
  constructor(@InjectModel(PLANNING_MODEL) private readonly items: Model<any>) {}
  private map(row: any): PlanningRecord {
    const value = row.toObject ? row.toObject() : row;
    return { ...value, id: String(value._id), userId: String(value.userId) };
  }
  async list(userId: string, kind: PlanningKind) {
    const rows = await this.items
      .find({ userId: new Types.ObjectId(userId), kind })
      .sort({ createdAt: -1, _id: -1 })
      .lean()
      .exec();
    return rows.map((row) => this.map(row));
  }
  async create(item: NewItem) {
    return this.map(await this.items.create({ ...item, userId: new Types.ObjectId(item.userId) }));
  }
  async contribute(userId: string, id: string, entry: GoalContribution): Promise<PlanningRecord> {
    const where = { _id: id, userId: new Types.ObjectId(userId), kind: 'goals' };
    for (let attempt = 0; attempt < 10; attempt++) {
      const current = await this.items.findOne(where).lean().exec();
      if (!current) throw new NotFoundException('Goal not found.');
      const changes = addContribution(this.map(current), entry);
      if (!changes) return this.map(current);
      const row = await this.items
        .findOneAndUpdate({ ...where, saved: current.saved }, { $set: changes }, { new: true })
        .lean()
        .exec();
      if (row) return this.map(row);
    }
    throw new ConflictException('Goal changed. Retry the contribution.');
  }
  async update(userId: string, kind: PlanningKind, id: string, patch: Patch) {
    const current = await this.items
      .findOne({ _id: id, userId: new Types.ObjectId(userId), kind })
      .lean()
      .exec();
    if (!current) return null;
    const changes =
      patch.month !== undefined && patch.month !== current.month
        ? { ...patch, alertTriggeredAt: null, alertReadAt: null }
        : patch;
    const row = await this.items
      .findOneAndUpdate({ _id: id, userId: new Types.ObjectId(userId), kind }, changes, {
        new: true,
      })
      .lean()
      .exec();
    return row ? this.map(row) : null;
  }
  async claimAlert(userId: string, id: string) {
    await this.items
      .updateOne(
        { _id: id, userId: new Types.ObjectId(userId), kind: 'budgets', alertTriggeredAt: null },
        { $set: { alertTriggeredAt: new Date() } },
      )
      .exec();
  }
  async readAlert(userId: string, id: string) {
    const result = await this.items
      .updateOne(
        {
          _id: id,
          userId: new Types.ObjectId(userId),
          kind: 'budgets',
          alertTriggeredAt: { $ne: null },
          alertReadAt: null,
        },
        { $set: { alertReadAt: new Date() } },
      )
      .exec();
    return Boolean(result.modifiedCount);
  }
  async remove(userId: string, kind: PlanningKind, id: string) {
    return Boolean(
      (await this.items.deleteOne({ _id: id, userId: new Types.ObjectId(userId), kind }).exec())
        .deletedCount,
    );
  }
}
