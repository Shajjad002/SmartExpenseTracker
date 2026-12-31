import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DuplicateNameError } from '../common/persistence-errors';
import { CategoryEntity } from './category.entity';
import { CATEGORY_REPOSITORY, CategoryPatch, ICategoryRepository } from './category.repository';
import { CreateCategoryDto, ListCategoriesQuery, UpdateCategoryDto } from './categories.dto';

const duplicateName = () =>
  new ConflictException('A category with this name already exists for this type.');

@Injectable()
export class CategoriesService {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: ICategoryRepository) {}

  async list(userId: string, query: ListCategoriesQuery) {
    const rows = await this.categories.list(userId, {
      type: query.type,
      includeArchived: query.includeArchived ?? false,
    });
    return rows.map(toResponse);
  }

  async get(userId: string, id: string) {
    return toResponse(await this.findVisibleOrThrow(userId, id));
  }

  async create(userId: string, dto: CreateCategoryDto) {
    if (await this.categories.nameTaken(userId, dto.type, dto.name)) throw duplicateName();
    try {
      const created = await this.categories.create({
        userId,
        name: dto.name,
        type: dto.type,
        icon: dto.icon ?? null,
        color: dto.color ?? null,
      });
      return toResponse(created);
    } catch (e) {
      if (e instanceof DuplicateNameError) throw duplicateName();
      throw e;
    }
  }

  async update(userId: string, id: string, dto: UpdateCategoryDto) {
    const current = await this.findOwnCustomOrThrow(userId, id);
    const patch: CategoryPatch = {};
    if (dto.name !== undefined && dto.name !== current.name) {
      if (await this.categories.nameTaken(userId, current.type, dto.name, id))
        throw duplicateName();
      patch.name = dto.name;
    }
    if (dto.icon !== undefined) patch.icon = dto.icon;
    if (dto.color !== undefined) patch.color = dto.color;
    if (Object.keys(patch).length === 0) return toResponse(current);
    return this.apply(userId, id, patch);
  }

  /** Archived categories disappear from pickers but stay on existing transactions and reports. */
  async archive(userId: string, id: string) {
    return this.setActive(userId, id, false);
  }

  async restore(userId: string, id: string) {
    return this.setActive(userId, id, true);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOwnCustomOrThrow(userId, id);
    if (!(await this.categories.deleteIfUnused(userId, id))) {
      if (await this.categories.findVisible(userId, id)) {
        throw new ConflictException(
          'This category is used by transactions and cannot be deleted. Archive it instead.',
        );
      }
      throw new NotFoundException('Category not found.');
    }
  }

  private async setActive(userId: string, id: string, isActive: boolean) {
    const current = await this.findOwnCustomOrThrow(userId, id);
    if (current.isActive === isActive) return toResponse(current);
    return this.apply(userId, id, { isActive });
  }

  private async apply(userId: string, id: string, patch: CategoryPatch) {
    try {
      const updated = await this.categories.update(userId, id, patch);
      if (!updated) throw new NotFoundException('Category not found.');
      return toResponse(updated);
    } catch (e) {
      if (e instanceof DuplicateNameError) throw duplicateName();
      throw e;
    }
  }

  /** Another user's category is reported as missing (404), never as forbidden. */
  private async findVisibleOrThrow(userId: string, id: string) {
    const category = await this.categories.findVisible(userId, id);
    if (!category) throw new NotFoundException('Category not found.');
    return category;
  }

  private async findOwnCustomOrThrow(userId: string, id: string) {
    const category = await this.findVisibleOrThrow(userId, id);
    if (category.isSystem) throw new ForbiddenException('System categories cannot be modified.');
    return category;
  }
}

function toResponse(c: CategoryEntity) {
  return {
    id: c.id,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
    isSystem: c.isSystem,
    isActive: c.isActive,
  };
}
