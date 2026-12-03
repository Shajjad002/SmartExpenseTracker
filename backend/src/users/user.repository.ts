import { UserEntity, UserSettingsEntity } from './user.entity';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export class DuplicateEmailError extends Error {}

export type NewUser = Pick<UserEntity, 'fullName' | 'email' | 'normalizedEmail' | 'passwordHash'>;
export type UserPatch = Partial<
  Pick<
    UserEntity,
    'fullName' | 'passwordHash' | 'emailVerifiedAt' | 'failedLoginCount' | 'lockoutEndAt'
  >
>;
export type SettingsPatch = Partial<
  Pick<UserSettingsEntity, 'currencyCode' | 'locale' | 'language' | 'theme' | 'timeZone'>
>;

/** Persistence port. The application layer depends on this, not on TypeORM. */
export interface IUserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByNormalizedEmail(normalizedEmail: string): Promise<UserEntity | null>;
  /** Creates the user and default settings atomically. Throws DuplicateEmailError on unique violation. */
  createWithSettings(data: NewUser): Promise<UserEntity>;
  update(id: string, patch: UserPatch): Promise<void>;
  getSettings(userId: string): Promise<UserSettingsEntity | null>;
  updateSettings(userId: string, patch: SettingsPatch): Promise<UserSettingsEntity | null>;
}
