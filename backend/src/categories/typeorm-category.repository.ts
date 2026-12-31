import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, IsNull, Repository } from 'typeorm';
import {
  DuplicateNameError,
  isForeignKeyViolation,
  isUniqueViolation,
} from '../common/persistence-errors';
import { CategoryEntity, CategoryType } from './category.entity';
import { CategoryPatch, ICategoryRepository, NewCategory } from './category.repository';

@Injectable()
export class TypeOrmCategoryRepository implements ICategoryRepository {
  constructor(
    @InjectRepository(CategoryEntity) private readonly categories: Repository<CategoryEntity>,
  ) {}

  list(userId: string, opts: { type?: CategoryType; includeArchived: boolean }) {
    const qb = this.categories
      .createQueryBuilder('c')
      .where(
        new Brackets((w) => w.where('c.userId = :userId', { userId }).orWhere('c.isSystem = 1')),
      );
    if (opts.type) qb.andWhere('c.type = :type', { type: opts.type });
    if (!opts.includeArchived) qb.andWhere('c.isActive = 1');
    return qb
      .orderBy('c.type', 'ASC')
      .addOrderBy('c.isSystem', 'DESC')
      .addOrderBy('c.name', 'ASC')
      .getMany();
  }

  findVisible(userId: string, id: string) {
    return this.categories.findOne({
      where: [
        { id, userId },
        { id, userId: IsNull(), isSystem: true },
      ],
    });
  }

  async nameTaken(userId: string, type: CategoryType, name: string, excludeId?: string) {
    const qb = this.categories
      .createQueryBuilder('c')
      .where('c.type = :type AND c.name = :name', { type, name }) // default SQL Server collation is case-insensitive
      .andWhere(
        new Brackets((w) => w.where('c.userId = :userId', { userId }).orWhere('c.isSystem = 1')),
      );
    if (excludeId) qb.andWhere('c.id <> :excludeId', { excludeId });
    return (await qb.getCount()) > 0;
  }

  async create(data: NewCategory) {
    try {
      return await this.categories.save(this.categories.create({ ...data, isSystem: false }));
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
  }

  async update(userId: string, id: string, patch: CategoryPatch) {
    try {
      const result = await this.categories.update(
        { id, userId, isSystem: false },
        { ...patch, updatedAt: new Date() },
      );
      if (!result.affected) return null;
    } catch (e) {
      if (isUniqueViolation(e)) throw new DuplicateNameError();
      throw e;
    }
    return this.findVisible(userId, id);
  }

  async deleteIfUnused(userId: string, id: string) {
    try {
      const result = await this.categories
        .createQueryBuilder()
        .delete()
        .from(CategoryEntity)
        .where('Id = :id AND UserId = :userId AND IsSystem = 0', { id, userId })
        .andWhere(
          'NOT EXISTS (SELECT 1 FROM Transactions WHERE UserId = :userId AND CategoryId = :id)',
        )
        .execute();
      return (result.affected ?? 0) > 0;
    } catch (e) {
      // A transaction (or, later, a budget) referenced it between the check and the delete.
      if (isForeignKeyViolation(e)) return false;
      throw e;
    }
  }
}
