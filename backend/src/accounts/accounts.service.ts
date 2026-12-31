import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { computeBalance, isNegative, normalizeDecimal } from '../common/decimal.util';
import { DuplicateNameError } from '../common/persistence-errors';
import { IUserRepository, USER_REPOSITORY } from '../users/user.repository';
import { AccountEntity } from './account.entity';
import {
  ACCOUNT_REPOSITORY,
  AccountPatch,
  IAccountRepository,
  MovementTotals,
} from './account.repository';
import { CreateAccountDto, UpdateAccountDto } from './accounts.dto';

const NO_MOVEMENTS: MovementTotals = { credits: '0.0000', debits: '0.0000' };
const DEFAULT_CURRENCY = 'BDT';

const duplicateName = () => new ConflictException('You already have an account with this name.');
const staleVersion = () =>
  new ConflictException('This account was changed elsewhere. Reload it and try again.');

@Injectable()
export class AccountsService {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: IAccountRepository,
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
  ) {}

  async list(userId: string, includeArchived: boolean) {
    const rows = await this.accounts.list(userId, { includeArchived });
    const totals = await this.accounts.getMovementTotals(
      userId,
      rows.map((r) => r.id),
    );
    return rows.map((r) => this.toResponse(r, totals.get(r.id)));
  }

  async get(userId: string, id: string) {
    const account = await this.findOrThrow(userId, id);
    return this.withBalance(userId, account);
  }

  async create(userId: string, dto: CreateAccountDto) {
    const currencyCode =
      dto.currencyCode ?? (await this.users.getSettings(userId))?.currencyCode ?? DEFAULT_CURRENCY;
    const openingBalance = normalizeDecimal(dto.openingBalance ?? '0');
    this.assertOpeningBalanceAllowed(dto.accountType, openingBalance);
    try {
      const created = await this.accounts.create({
        userId,
        accountName: dto.accountName,
        accountType: dto.accountType,
        currencyCode,
        openingBalance,
      });
      return this.toResponse(created);
    } catch (e) {
      if (e instanceof DuplicateNameError) throw duplicateName();
      throw e;
    }
  }

  async update(userId: string, id: string, dto: UpdateAccountDto) {
    const current = await this.findOrThrow(userId, id);
    const expected = dto.rowVersion ?? current.rowVersion;
    if (expected !== current.rowVersion) throw staleVersion();

    const patch: AccountPatch = {};
    if (dto.accountName !== undefined && dto.accountName !== current.accountName) {
      patch.accountName = dto.accountName;
    }
    if (dto.accountType !== undefined && dto.accountType !== current.accountType) {
      patch.accountType = dto.accountType;
    }
    const openingBalance =
      dto.openingBalance !== undefined ? normalizeDecimal(dto.openingBalance) : undefined;
    const currencyChanged =
      dto.currencyCode !== undefined && dto.currencyCode !== current.currencyCode;
    const openingChanged =
      openingBalance !== undefined && openingBalance !== current.openingBalance;

    // Changing currency or opening balance rewrites history, so it is only allowed while the
    // account has no transactions. (Sprint 4's posting code must re-check inside its DB transaction.)
    if (currencyChanged || openingChanged) {
      if (await this.accounts.hasActivity(userId, id)) {
        throw new ConflictException(
          'Currency and opening balance cannot be changed after the account has transactions.',
        );
      }
      if (currencyChanged) patch.currencyCode = dto.currencyCode;
      if (openingChanged) patch.openingBalance = openingBalance;
    }

    this.assertOpeningBalanceAllowed(
      patch.accountType ?? current.accountType,
      patch.openingBalance ?? current.openingBalance,
    );

    if (Object.keys(patch).length === 0) return this.withBalance(userId, current);
    return this.applyUpdate(userId, id, patch, current.rowVersion);
  }

  /** Archived accounts stay in history and reports but cannot receive new transactions. */
  async archive(userId: string, id: string) {
    return this.setActive(userId, id, false);
  }

  async restore(userId: string, id: string) {
    return this.setActive(userId, id, true);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOrThrow(userId, id);
    if (!(await this.accounts.deleteIfUnused(userId, id))) {
      // Still there, so it was refused for having transactions (or it was deleted concurrently).
      if (await this.accounts.findOwned(userId, id)) {
        throw new ConflictException(
          'This account has transactions and cannot be deleted. Archive it instead.',
        );
      }
      throw new NotFoundException('Account not found.');
    }
  }

  private async setActive(userId: string, id: string, isActive: boolean) {
    const current = await this.findOrThrow(userId, id);
    if (current.isActive === isActive) return this.withBalance(userId, current);
    return this.applyUpdate(userId, id, { isActive }, current.rowVersion);
  }

  private async applyUpdate(userId: string, id: string, patch: AccountPatch, version: number) {
    try {
      const updated = await this.accounts.update(userId, id, patch, version);
      if (!updated) throw staleVersion();
      return this.withBalance(userId, updated);
    } catch (e) {
      if (e instanceof DuplicateNameError) throw duplicateName();
      throw e;
    }
  }

  /** Only credit cards can start in debt; everything else must start at zero or above. */
  private assertOpeningBalanceAllowed(accountType: string, openingBalance: string) {
    if (accountType !== 'CreditCard' && isNegative(openingBalance)) {
      throw new BadRequestException(
        'Only credit card accounts can have a negative opening balance.',
      );
    }
  }

  private async findOrThrow(userId: string, id: string) {
    const account = await this.accounts.findOwned(userId, id);
    if (!account) throw new NotFoundException('Account not found.');
    return account;
  }

  private async withBalance(userId: string, account: AccountEntity) {
    const totals = await this.accounts.getMovementTotals(userId, [account.id]);
    return this.toResponse(account, totals.get(account.id));
  }

  /** currentBalance = OpeningBalance + Σ(Credit) − Σ(Debit) (ADR-002); never stored, always derived. */
  private toResponse(a: AccountEntity, totals: MovementTotals = NO_MOVEMENTS) {
    return {
      id: a.id,
      accountName: a.accountName,
      accountType: a.accountType,
      currencyCode: a.currencyCode,
      openingBalance: a.openingBalance,
      currentBalance: computeBalance(a.openingBalance, totals.credits, totals.debits),
      isActive: a.isActive,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      rowVersion: a.rowVersion,
    };
  }
}
