import { AccountEntity } from './account.entity';

export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');

export type NewAccount = Pick<
  AccountEntity,
  'userId' | 'accountName' | 'accountType' | 'currencyCode' | 'openingBalance'
>;
export type AccountPatch = Partial<
  Pick<
    AccountEntity,
    'accountName' | 'accountType' | 'currencyCode' | 'openingBalance' | 'isActive'
  >
>;

/** Ledger movement totals for one account, as exact 4-dp decimal strings. */
export interface MovementTotals {
  credits: string;
  debits: string;
}

/**
 * Persistence port. Every method takes the owning userId and must filter by it: ownership is
 * enforced in the query itself, so a record of another user is indistinguishable from a missing one.
 */
export interface IAccountRepository {
  /** Throws DuplicateNameError when the user already has a live account with this name. */
  create(data: NewAccount): Promise<AccountEntity>;
  list(userId: string, opts: { includeArchived: boolean }): Promise<AccountEntity[]>;
  findOwned(userId: string, id: string): Promise<AccountEntity | null>;
  /**
   * Optimistic-concurrency update: applies the patch only if RowVersion still equals
   * `expectedRowVersion`. Returns the updated row, or null if the row is gone or was changed
   * by someone else. Throws DuplicateNameError on a name clash.
   */
  update(
    userId: string,
    id: string,
    patch: AccountPatch,
    expectedRowVersion: number,
  ): Promise<AccountEntity | null>;
  /** True if any ledger entry or transaction references the account. */
  hasActivity(userId: string, id: string): Promise<boolean>;
  /** One grouped query for all ids (no N+1). Accounts without movements are absent from the map. */
  getMovementTotals(userId: string, ids: string[]): Promise<Map<string, MovementTotals>>;
  /** Soft-deletes only if the account has no activity, atomically. False if missing or in use. */
  deleteIfUnused(userId: string, id: string): Promise<boolean>;
}
