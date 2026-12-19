import {
  IRefreshTokenRepository,
  IUserTokenRepository,
  NewRefreshToken,
  NewUserToken,
} from '../src/auth/auth-token.repositories';
import {
  RefreshTokenEntity,
  UserTokenEntity,
  UserTokenPurpose,
} from '../src/auth/auth-token.entities';
import { UserEntity, UserSettingsEntity } from '../src/users/user.entity';
import {
  AdminUserRow,
  DuplicateEmailError,
  IUserRepository,
  NewUser,
  SettingsPatch,
  UserPatch,
} from '../src/users/user.repository';

let seq = 0;
const nextId = () => String(++seq);

export class InMemoryUserRepository implements IUserRepository {
  users = new Map<string, UserEntity>();
  settings = new Map<string, UserSettingsEntity>();

  async findById(id: string) {
    return this.users.get(id) ?? null;
  }
  async findByNormalizedEmail(e: string) {
    return [...this.users.values()].find((u) => u.normalizedEmail === e) ?? null;
  }
  async createWithSettings(data: NewUser) {
    if (await this.findByNormalizedEmail(data.normalizedEmail)) throw new DuplicateEmailError();
    const user = Object.assign(new UserEntity(), data, {
      id: nextId(),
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
    const s = this.settings.get(userId);
    if (!s) return null;
    Object.assign(s, patch);
    return s;
  }
  async listForAdmin(search: string, page: number, pageSize: number) {
    const query = search.trim().toLowerCase();
    const matches = [...this.users.values()]
      .filter((user) => !user.isDeleted)
      .filter((user) => !query || `${user.fullName} ${user.email}`.toLowerCase().includes(query))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const items: AdminUserRow[] = matches
      .slice((page - 1) * pageSize, page * pageSize)
      .map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        emailVerified: Boolean(user.emailVerifiedAt),
        isActive: user.isActive,
        createdAt: user.createdAt,
      }));
    return { items, total: matches.length };
  }
  async adminUserCounts() {
    const users = [...this.users.values()].filter((user) => !user.isDeleted);
    return {
      total: users.length,
      active: users.filter((user) => user.isActive).length,
      verified: users.filter((user) => Boolean(user.emailVerifiedAt)).length,
    };
  }
}

export class InMemoryRefreshTokenRepository implements IRefreshTokenRepository {
  tokens: RefreshTokenEntity[] = [];
  async create(d: NewRefreshToken) {
    const t = Object.assign(new RefreshTokenEntity(), d, {
      id: nextId(),
      revokedAt: null,
      createdAt: new Date(),
    });
    this.tokens.push(t);
    return t;
  }
  async findByHash(h: string) {
    return this.tokens.find((t) => t.tokenHash === h) ?? null;
  }
  async revoke(id: string) {
    const t = this.tokens.find((x) => x.id === id);
    if (!t || t.revokedAt) return false;
    t.revokedAt = new Date();
    return true;
  }
  async revokeFamily(f: string) {
    this.tokens
      .filter((t) => t.familyId === f && !t.revokedAt)
      .forEach((t) => (t.revokedAt = new Date()));
  }
  async revokeAllForUser(u: string) {
    this.tokens
      .filter((t) => t.userId === u && !t.revokedAt)
      .forEach((t) => (t.revokedAt = new Date()));
  }
}

export class InMemoryUserTokenRepository implements IUserTokenRepository {
  tokens: UserTokenEntity[] = [];
  async create(d: NewUserToken) {
    const t = Object.assign(new UserTokenEntity(), d, {
      id: nextId(),
      usedAt: null,
      createdAt: new Date(),
    });
    this.tokens.push(t);
    return t;
  }
  async findValid(h: string, p: UserTokenPurpose) {
    return (
      this.tokens.find(
        (t) => t.tokenHash === h && t.purpose === p && !t.usedAt && t.expiresAt > new Date(),
      ) ?? null
    );
  }
  async consume(id: string) {
    const t = this.tokens.find((x) => x.id === id);
    if (!t || t.usedAt) return false;
    t.usedAt = new Date();
    return true;
  }
  async invalidateAll(u: string, p: UserTokenPurpose) {
    this.tokens
      .filter((t) => t.userId === u && t.purpose === p && !t.usedAt)
      .forEach((t) => (t.usedAt = new Date()));
  }
}

/** Captures outgoing mail so tests can read verification/reset links. */
export class CapturingMailService {
  sent: { type: 'verify' | 'reset'; to: string; link: string }[] = [];
  async sendEmailVerification(to: string, link: string) {
    this.sent.push({ type: 'verify', to, link });
  }
  async sendPasswordReset(to: string, link: string) {
    this.sent.push({ type: 'reset', to, link });
  }
  lastToken(type: 'verify' | 'reset') {
    const m = [...this.sent].reverse().find((s) => s.type === type);
    return m ? new URL(m.link).searchParams.get('token')! : undefined;
  }
}
