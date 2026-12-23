import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InjectRepository } from '@nestjs/typeorm';
import { Model, Types } from 'mongoose';
import { Repository } from 'typeorm';
import { PLANNING_MODEL, PlanningEntity, PlanningKind, PlanningRecord } from './planning.entity';

export const PLANNING_REPOSITORY = Symbol('PLANNING_REPOSITORY');
type NewItem = Omit<PlanningRecord, 'id' | 'createdAt'>;
type Patch = Partial<Pick<PlanningRecord, 'name' | 'target' | 'saved' | 'month' | 'categoryId' | 'threshold'>>;
export interface PlanningRepository {
  list(userId: string, kind: PlanningKind): Promise<PlanningRecord[]>;
  create(item: NewItem): Promise<PlanningRecord>;
  update(
    userId: string,
    kind: PlanningKind,
    id: string,
    patch: Patch,
  ): Promise<PlanningRecord | null>;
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
  async update(userId: string, kind: PlanningKind, id: string, patch: Patch) {
    const where = { userId, kind, id };
    await this.items.update(where, patch);
    return this.items.findOneBy(where);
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
  async update(userId: string, kind: PlanningKind, id: string, patch: Patch) {
    const row = await this.items
      .findOneAndUpdate({ _id: id, userId: new Types.ObjectId(userId), kind }, patch, { new: true })
      .lean()
      .exec();
    return row ? this.map(row) : null;
  }
  async remove(userId: string, kind: PlanningKind, id: string) {
    return Boolean(
      (await this.items.deleteOne({ _id: id, userId: new Types.ObjectId(userId), kind }).exec())
        .deletedCount,
    );
  }
}

