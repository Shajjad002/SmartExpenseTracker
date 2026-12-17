import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IRefreshTokenRepository, REFRESH_TOKEN_REPOSITORY } from '../auth/auth-token.repositories';
import { IUserRepository, USER_REPOSITORY } from '../users/user.repository';
import {
  ITransactionRepository,
  TRANSACTION_REPOSITORY,
} from '../transactions/transaction.repository';

@Injectable()
export class AdminService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: IRefreshTokenRepository,
    private readonly config: ConfigService,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: ITransactionRepository,
  ) {}

  async summary() {
    const [users, transactions] = await Promise.all([
      this.users.adminUserCounts(),
      this.transactions.countAllForAdmin(),
    ]);
    return { ...users, transactions };
  }

  listUsers(search = '', page = 1, pageSize = 20) {
    return this.users.listForAdmin(search, page, pageSize);
  }

  async setUserStatus(id: string, isActive: boolean): Promise<void> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('User not found.');
    const adminEmails = this.config.get<string[]>('adminEmails') ?? [];
    if (!isActive && adminEmails.includes(user.email.trim().toLowerCase()))
      throw new ForbiddenException(
        'Allow-listed administrator accounts cannot be disabled through user management.',
      );
    if (user.isActive === isActive) return;
    await this.users.update(id, { isActive });
    if (!isActive) await this.refreshTokens.revokeAllForUser(id);
  }
}
