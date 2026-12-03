import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Sprint 3: name uniqueness for accounts/categories, plus the indexes behind the
 * "is this account/category used?" checks. Relies on SQL Server's default case-insensitive
 * collation, so "wallet" and "Wallet" clash.
 */
export class AccountsCategoriesConstraints1794960003000 implements MigrationInterface {
  name = 'AccountsCategoriesConstraints1794960003000';

  public async up(q: QueryRunner): Promise<void> {
    // A user's live (non-deleted) accounts must have distinct names; archived ones keep reserving theirs.
    await q.query(
      `CREATE UNIQUE INDEX UX_Accounts_User_Name ON Accounts (UserId, AccountName) WHERE IsDeleted = 0`,
    );
    await q.query(
      `CREATE UNIQUE INDEX UX_Categories_User_Type_Name ON Categories (UserId, Type, Name) WHERE UserId IS NOT NULL`,
    );
    await q.query(
      `CREATE UNIQUE INDEX UX_Categories_System_Type_Name ON Categories (Type, Name) WHERE IsSystem = 1`,
    );
    // Lets the account "has activity" check seek on transfers into an account.
    await q.query(
      `CREATE INDEX IX_Transactions_User_DestAccount ON Transactions (UserId, DestinationAccountId) WHERE DestinationAccountId IS NOT NULL`,
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS IX_Transactions_User_DestAccount ON Transactions`);
    await q.query(`DROP INDEX IF EXISTS UX_Categories_System_Type_Name ON Categories`);
    await q.query(`DROP INDEX IF EXISTS UX_Categories_User_Type_Name ON Categories`);
    await q.query(`DROP INDEX IF EXISTS UX_Accounts_User_Name ON Accounts`);
  }
}
