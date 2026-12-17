import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import type { AppConfig } from '../config/configuration';
import { generateToken, hashToken, normalizeEmail } from '../common/crypto.util';
import { IMailService, MAIL_SERVICE } from '../mail/mail.service';
import { UserEntity } from '../users/user.entity';
import { DuplicateEmailError, IUserRepository, USER_REPOSITORY } from '../users/user.repository';
import { UserTokenPurpose } from './auth-token.entities';
import {
  IRefreshTokenRepository,
  IUserTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
  USER_TOKEN_REPOSITORY,
} from './auth-token.repositories';
import { LoginDto, RegisterDto } from './auth.dto';

export interface RequestContext {
  ip?: string;
  userAgent?: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: {
    id: string;
    fullName: string;
    email: string;
    emailVerified: boolean;
    role: 'admin' | 'user';
  };
}

const INVALID_CREDENTIALS = 'Invalid email or password.';
const INVALID_REFRESH = 'Invalid or expired refresh token.';
const INVALID_TOKEN = 'The link is invalid or has expired.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly cfg: AppConfig['auth'];
  private readonly adminEmails: string[];
  private readonly appBaseUrl: string;
  private readonly authLinkBaseUrl: string;
  private dummyHash?: string;

  constructor(
    config: ConfigService,
    private readonly jwt: JwtService,
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: IRefreshTokenRepository,
    @Inject(USER_TOKEN_REPOSITORY) private readonly userTokens: IUserTokenRepository,
    @Inject(MAIL_SERVICE) private readonly mail: IMailService,
  ) {
    this.cfg = config.getOrThrow<AppConfig['auth']>('auth');
    this.adminEmails = config.get<AppConfig['adminEmails']>('adminEmails') ?? [];
    this.appBaseUrl = config.get<string>('appBaseUrl') ?? '';
    this.authLinkBaseUrl = config.get<string>('authLinkBaseUrl') ?? this.appBaseUrl;
  }

  async register(dto: RegisterDto, ctx: RequestContext): Promise<AuthResult> {
    const email = dto.email.trim();
    const normalizedEmail = normalizeEmail(email);
    if (await this.users.findByNormalizedEmail(normalizedEmail)) {
      throw new ConflictException('An account with this email already exists.');
    }
    const passwordHash = await bcrypt.hash(dto.password, this.cfg.bcryptRounds);
    let user: UserEntity;
    try {
      user = await this.users.createWithSettings({
        fullName: dto.fullName.trim(),
        email,
        normalizedEmail,
        passwordHash,
      });
    } catch (e) {
      if (e instanceof DuplicateEmailError)
        throw new ConflictException('An account with this email already exists.');
      throw e;
    }
    await this.sendEmailVerification(user);
    return this.issueTokens(user, ctx, undefined, false);
  }

  async login(dto: LoginDto, ctx: RequestContext): Promise<AuthResult> {
    const user = await this.users.findByNormalizedEmail(normalizeEmail(dto.email));
    if (!user) {
      // Equalise timing so response time doesn't reveal whether the email exists.
      await bcrypt.compare(dto.password, await this.getDummyHash());
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (user.lockoutEndAt && user.lockoutEndAt > new Date()) {
      throw new UnauthorizedException('Too many failed attempts. Try again later.');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok || !user.isActive) {
      if (!ok) await this.registerFailedLogin(user);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (user.failedLoginCount > 0 || user.lockoutEndAt) {
      await this.users.update(user.id, { failedLoginCount: 0, lockoutEndAt: null });
    }
    return this.issueTokens(user, ctx);
  }

  /** Rotates the refresh token. Presenting an already-rotated token revokes the whole family. */
  async refresh(rawToken: string, ctx: RequestContext): Promise<AuthResult> {
    const stored = await this.refreshTokens.findByHash(hashToken(rawToken));
    if (!stored) throw new UnauthorizedException(INVALID_REFRESH);
    if (stored.revokedAt) {
      await this.refreshTokens.revokeFamily(stored.familyId); // reuse detected
      this.logger.warn(`Refresh token reuse detected for user ${stored.userId}; family revoked.`);
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (stored.expiresAt <= new Date()) throw new UnauthorizedException(INVALID_REFRESH);

    const user = await this.users.findById(stored.userId);
    if (!user || !user.isActive) throw new UnauthorizedException(INVALID_REFRESH);

    if (!(await this.refreshTokens.revoke(stored.id))) {
      await this.refreshTokens.revokeFamily(stored.familyId); // lost a concurrent rotation race
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    return this.issueTokens(user, ctx, stored.familyId);
  }

  /** Idempotent: unknown tokens are ignored. Revokes the device session (token family). */
  async logout(rawToken: string): Promise<void> {
    const stored = await this.refreshTokens.findByHash(hashToken(rawToken));
    if (stored) await this.refreshTokens.revokeFamily(stored.familyId);
  }

  /** Always succeeds from the caller's view, so it cannot be used to discover registered emails. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByNormalizedEmail(normalizeEmail(email));
    if (!user || !user.isActive) return;
    await this.userTokens.invalidateAll(user.id, 'PasswordReset');
    const raw = await this.createUserToken(
      user.id,
      'PasswordReset',
      this.cfg.resetTokenTtlMinutes * 60_000,
    );
    await this.safeSend(() =>
      this.mail.sendPasswordReset(
        user.email,
        `${this.authLinkBaseUrl}/reset-password?token=${raw}`,
      ),
    );
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const token = await this.userTokens.findValid(hashToken(rawToken), 'PasswordReset');
    if (!token || !(await this.userTokens.consume(token.id)))
      throw new BadRequestException(INVALID_TOKEN);
    const passwordHash = await bcrypt.hash(newPassword, this.cfg.bcryptRounds);
    await this.users.update(token.userId, {
      passwordHash,
      failedLoginCount: 0,
      lockoutEndAt: null,
    });
    await this.refreshTokens.revokeAllForUser(token.userId); // sign out everywhere
  }

  async verifyEmail(rawToken: string): Promise<void> {
    const token = await this.userTokens.findValid(hashToken(rawToken), 'EmailVerification');
    if (!token || !(await this.userTokens.consume(token.id)))
      throw new BadRequestException(INVALID_TOKEN);
    await this.users.update(token.userId, { emailVerifiedAt: new Date() });
  }

  /** Sends a fresh verification link without revealing whether the address is registered. */
  async resendEmailVerification(email: string): Promise<void> {
    const user = await this.users.findByNormalizedEmail(normalizeEmail(email));
    if (!user || !user.isActive || user.emailVerifiedAt) return;
    await this.userTokens.invalidateAll(user.id, 'EmailVerification');
    await this.sendEmailVerification(user);
  }

  // ---- helpers ----

  private async issueTokens(
    user: UserEntity,
    ctx: RequestContext,
    familyId: string = randomUUID(),
    allowAdmin = true,
  ): Promise<AuthResult> {
    const role =
      allowAdmin && !!user.emailVerifiedAt && this.adminEmails.includes(normalizeEmail(user.email))
        ? 'admin'
        : 'user';
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, role });
    const refreshToken = generateToken();
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + this.cfg.refreshTtlDays * 86_400_000),
      createdByIp: ctx.ip?.slice(0, 64) ?? null,
      userAgent: ctx.userAgent?.slice(0, 256) ?? null,
    });
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.cfg.accessTtlSeconds,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        emailVerified: !!user.emailVerifiedAt,
        role,
      },
    };
  }

  private async registerFailedLogin(user: UserEntity): Promise<void> {
    const failed = user.failedLoginCount + 1;
    if (failed >= this.cfg.maxFailedLogins) {
      await this.users.update(user.id, {
        failedLoginCount: 0,
        lockoutEndAt: new Date(Date.now() + this.cfg.lockoutMinutes * 60_000),
      });
    } else {
      await this.users.update(user.id, { failedLoginCount: failed });
    }
  }

  private async sendEmailVerification(user: UserEntity): Promise<void> {
    const raw = await this.createUserToken(
      user.id,
      'EmailVerification',
      this.cfg.emailTokenTtlHours * 3_600_000,
    );
    await this.safeSend(() =>
      this.mail.sendEmailVerification(
        user.email,
        `${this.authLinkBaseUrl}/verify-email?token=${raw}`,
      ),
    );
  }

  private async createUserToken(
    userId: string,
    purpose: UserTokenPurpose,
    ttlMs: number,
  ): Promise<string> {
    const raw = generateToken();
    await this.userTokens.create({
      userId,
      purpose,
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + ttlMs),
    });
    return raw;
  }

  /** A mail outage must not fail registration or leak whether an account exists. */
  private async safeSend(fn: () => Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (e) {
      this.logger.error(`Failed to send email: ${(e as Error).message}`);
    }
  }

  private async getDummyHash(): Promise<string> {
    return (this.dummyHash ??= await bcrypt.hash('timing-equaliser', this.cfg.bcryptRounds));
  }
}
