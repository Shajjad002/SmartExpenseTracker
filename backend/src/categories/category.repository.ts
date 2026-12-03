import { CategoryEntity, CategoryType } from './category.entity';

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

export type NewCategory = Pick<CategoryEntity, 'userId' | 'name' | 'type' | 'icon' | 'color'>;
export type CategoryPatch = Partial<Pick<CategoryEntity, 'name' | 'icon' | 'color' | 'isActive'>>;

/**
 * "Visible" = system categories (UserId NULL) plus the user's own. Mutations only ever touch the
 * user's own non-system rows; the userId + IsSystem = 0 filter is part of the query.
 */
export interface ICategoryRepository {
  list(
    userId: string,
    opts: { type?: CategoryType; includeArchived: boolean },
  ): Promise<CategoryEntity[]>;
  findVisible(userId: string, id: string): Promise<CategoryEntity | null>;
  /** Case-insensitive clash with a system category or one of the user's own. */
  nameTaken(userId: string, type: CategoryType, name: string, excludeId?: string): Promise<boolean>;
  /** Throws DuplicateNameError on a unique-index clash (covers the race after nameTaken). */
  create(data: NewCategory): Promise<CategoryEntity>;
  update(userId: string, id: string, patch: CategoryPatch): Promise<CategoryEntity | null>;
  /** Deletes the user's own category only if no transaction uses it. False if missing or in use. */
  deleteIfUnused(userId: string, id: string): Promise<boolean>;
}
