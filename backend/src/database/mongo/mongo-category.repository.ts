import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter } from 'mongoose';
import type { CategoryEntity, CategoryType } from '../../categories/category.entity';
import {
  CategoryPatch,
  ICategoryRepository,
  NewCategory,
} from '../../categories/category.repository';
import { DuplicateNameError, isUniqueViolation } from '../../common/persistence-errors';
import { toCategory } from './mappers';
import { escapeRegex, toObjectId } from './mongo.util';
import { CategoryDoc, CategoryDocument, TransactionDoc, TransactionDocument } from './schemas';

@Injectable()
export class MongoCategoryRepository implements ICategoryRepository {
  constructor(
    @InjectModel(CategoryDoc.name) private readonly categories: Model<CategoryDocument>,
    @InjectModel(TransactionDoc.name) private readonly transactions: Model<TransactionDocument>,
  ) {}

  async list(
    userId: string,
    opts: { type?: CategoryType; includeArchived: boolean },
  ): Promise<CategoryEntity[]> {
    const uid = toObjectId(userId);
    const filter: QueryFilter<CategoryDocument> = uid
      ? { $or: [{ userId: uid }, { isSystem: true }] }
      : { isSystem: true };
    if (opts.type) filter.type = opts.type;
    if (!opts.includeArchived) filter.isActive = true;

    const docs = await this.categories
      .find(filter)
      .sort({ type: 1, isSystem: -1, name: 1 })
      .lean()
      .exec();
    return docs.map(toCategory);
  }

  async findVisible(userId: string, id: string): Promise<CategoryEntity | null> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return null;
    const doc = await this.categories
      .findOne({ _id: oid, $or: [{ userId: uid }, { userId: null, isSystem: true }] })
      .lean()
      .exec();
    return doc ? toCategory(doc) : null;
  }

  async nameTaken(
    userId: string,
    type: CategoryType,
    name: string,
    excludeId?: string,
  ): Promise<boolean> {
    const uid = toObjectId(userId);
    if (!uid) return false;
    const filter: QueryFilter<CategoryDocument> = {
      type,
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
      $or: [{ userId: uid }, { isSystem: true }],
    };
    const excludeOid = toObjectId(excludeId);
    if (excludeOid) filter._id = { $ne: excludeOid };
    const count = await this.categories.countDocuments(filter).exec();
    return count > 0;
  }

  async create(data: NewCategory): Promise<CategoryEntity> {
    const uid = toObjectId(data.userId);
    if (!uid) throw new Error('Invalid userId');
    try {
      const created = await this.categories.create({
        ...data,
        userId: uid,
        isSystem: false,
        createdAt: new Date(),
      });
      return toCategory(created.toObject());
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  async update(userId: string, id: string, patch: CategoryPatch): Promise<CategoryEntity | null> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return null;
    try {
      const doc = await this.categories
        .findOneAndUpdate(
          { _id: oid, userId: uid, isSystem: false },
          { $set: { ...patch, updatedAt: new Date() } },
          { new: true },
        )
        .lean()
        .exec();
      return doc ? toCategory(doc) : null;
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  async deleteIfUnused(userId: string, id: string): Promise<boolean> {
    const uid = toObjectId(userId);
    const oid = toObjectId(id);
    if (!uid || !oid) return false;

    const used = await this.transactions.exists({ userId: uid, categoryId: oid }).exec();
    if (used) return false;

    const res = await this.categories.deleteOne({ _id: oid, userId: uid, isSystem: false }).exec();
    return res.deletedCount > 0;
  }
}
