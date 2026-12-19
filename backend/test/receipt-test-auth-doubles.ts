import {
  UserTokenPurpose,
  RefreshTokenEntity,
  UserTokenEntity,
} from '../src/auth/auth-token.entities';
import {
  IRefreshTokenRepository,
  IUserTokenRepository,
  NewRefreshToken,
  NewUserToken,
} from '../src/auth/auth-token.repositories';
import {
  DuplicateEmailError,
  IUserRepository,
  NewUser,
  SettingsPatch,
  UserPatch,
} from '../src/users/user.repository';
import { UserEntity, UserSettingsEntity } from '../src/users/user.entity';

let nextId = 0;

export class ReceiptTestUserRepository implements IUserRepository {
  private users = new Map<string, UserEntity>();
  private settings = new Map<string, UserSettingsEntity>();

  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findByNormalizedEmail(email: string) {
    return [...this.users.values()].find((user) => user.normalizedEmail === email) ?? null;
  }
  async createWithSettings(data: NewUser) {
    if (await this.findByNormalizedEmail(data.normalizedEmail)) throw new DuplicateEmailError();
    const user = Object.assign(new UserEntity(), data, {
      id: String(++nextId),
      isActive: true,
      emailVerifiedAt: null,
      failedLoginCount: 0,
      lockoutEndAt: null,
      createdAt: new Date(),
      updatedAt: null,
      isDeleted: false,
    });
    this.users.set(user.id, user);
    this.settings.set(
      user.id,
      Object.assign(new UserSettingsEntity(), {
        userId: user.id,
        currencyCode: 'BDT',
        locale: 'en-BD',
        language: 'en',
        theme: 'system',
        timeZone: 'Asia/Dhaka',
      }),
    );
    return user;
  }
  async update(id: string, patch: UserPatch) {
    Object.assign(this.users.get(id)!, patch);
  }
  async getSettings(userId: string) {
    return this.settings.get(userId) ?? null;
  }
  async updateSettings(userId: string, patch: SettingsPatch) {
    const settings = this.settings.get(userId);
    if (!settings) return null;
    Object.assign(settings, patch);
    return settings;
  }
  async listForAdmin() {
    return { items: [], total: 0 };
  }
  async adminUserCounts() {
    return { total: this.users.size, active: this.users.size, verified: 0 };
  }
}

export class ReceiptTestRefreshTokenRepository implements IRefreshTokenRepository {
  private tokens: RefreshTokenEntity[] = [];
  async create(data: NewRefreshToken) {
    const token = Object.assign(new RefreshTokenEntity(), data, {
      id: String(++nextId),
      revokedAt: null,
      createdAt: new Date(),
    });
    this.tokens.push(token);
    return token;
  }
  async findByHash(hash: string) {
    return this.tokens.find((token) => token.tokenHash === hash) ?? null;
  }
  async revoke(id: string) {
    const token = this.tokens.find((item) => item.id === id);
    if (!token || token.revokedAt) return false;
    token.revokedAt = new Date();
    return true;
  }
  async revokeFamily(familyId: string) {
    this.tokens
      .filter((token) => token.familyId === familyId && !token.revokedAt)
      .forEach((token) => (token.revokedAt = new Date()));
  }
  async revokeAllForUser(userId: string) {
    this.tokens
      .filter((token) => token.userId === userId && !token.revokedAt)
      .forEach((token) => (token.revokedAt = new Date()));
  }
}

export class ReceiptTestUserTokenRepository implements IUserTokenRepository {
  private tokens: UserTokenEntity[] = [];
  async create(data: NewUserToken) {
    const token = Object.assign(new UserTokenEntity(), data, {
      id: String(++nextId),
      usedAt: null,
      createdAt: new Date(),
    });
    this.tokens.push(token);
    return token;
  }
  async findValid(hash: string, purpose: UserTokenPurpose) {
    return (
      this.tokens.find(
        (token) =>
          token.tokenHash === hash &&
          token.purpose === purpose &&
          !token.usedAt &&
          token.expiresAt > new Date(),
      ) ?? null
    );
  }
  async consume(id: string) {
    const token = this.tokens.find((item) => item.id === id);
    if (!token || token.usedAt) return false;
    token.usedAt = new Date();
    return true;
  }
  async invalidateAll(userId: string, purpose: UserTokenPurpose) {
    this.tokens
      .filter((token) => token.userId === userId && token.purpose === purpose && !token.usedAt)
      .forEach((token) => (token.usedAt = new Date()));
  }
}

export class ReceiptTestMailService {
  async sendEmailVerification() {}
  async sendPasswordReset() {}
}
