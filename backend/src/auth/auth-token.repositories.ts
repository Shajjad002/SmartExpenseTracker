import { RefreshTokenEntity, UserTokenEntity, UserTokenPurpose } from './auth-token.entities';

export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');
export const USER_TOKEN_REPOSITORY = Symbol('USER_TOKEN_REPOSITORY');

export type NewRefreshToken = Pick<
  RefreshTokenEntity,
  'userId' | 'tokenHash' | 'familyId' | 'expiresAt' | 'createdByIp' | 'userAgent'
>;
export type NewUserToken = Pick<UserTokenEntity, 'userId' | 'purpose' | 'tokenHash' | 'expiresAt'>;

export interface IRefreshTokenRepository {
  create(data: NewRefreshToken): Promise<RefreshTokenEntity>;
  findByHash(tokenHash: string): Promise<RefreshTokenEntity | null>;
  /** Atomically revokes one token. Returns false if it was already revoked (lost a rotation race / reuse). */
  revoke(id: string): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}

export interface IUserTokenRepository {
  create(data: NewUserToken): Promise<UserTokenEntity>;
  /** Unused, unexpired token matching the hash and purpose. */
  findValid(tokenHash: string, purpose: UserTokenPurpose): Promise<UserTokenEntity | null>;
  /** Atomically marks the token used. Returns false if it was already consumed. */
  consume(id: string): Promise<boolean>;
  invalidateAll(userId: string, purpose: UserTokenPurpose): Promise<void>;
}
