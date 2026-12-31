import { MigrationInterface, QueryRunner } from 'typeorm';

export class TransactionIntegrity1794960004000 implements MigrationInterface {
  name = 'TransactionIntegrity1794960004000';

  public async up(q: QueryRunner): Promise<void> {
    // Keep transaction and ledger owners aligned even if a future application path is misconfigured.
    await q.query(
      `CREATE INDEX IX_Ledger_User_Transaction ON LedgerEntries (UserId, TransactionId)`,
    );
    await q.query(
      `CREATE INDEX IX_Transactions_User_Status_Date ON Transactions (UserId, Status, TransactionDate DESC, Id DESC)`,
    );
    // One original posting may be reversed only once. The filtered unique index makes retries safe.
    await q.query(
      `CREATE UNIQUE INDEX UX_Ledger_OneReversal ON LedgerEntries (UserId, ReversalOfEntryId) WHERE ReversalOfEntryId IS NOT NULL`,
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX UX_Ledger_OneReversal ON LedgerEntries`);
    await q.query(`DROP INDEX IX_Transactions_User_Status_Date ON Transactions`);
    await q.query(`DROP INDEX IX_Ledger_User_Transaction ON LedgerEntries`);
  }
}
