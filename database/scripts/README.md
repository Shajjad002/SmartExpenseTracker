# Database

- Engine: Microsoft SQL Server (2019+ / Azure SQL). Database name: `SmartExpenseTrackerDB`.
- **Migrations** live in `backend/src/database/migrations` (TypeORM, timestamp-ordered) so they version with the code that depends on them.
- Create DB: `npm run db:create` (in `backend/`). Apply: `npm run migration:run`. Roll back one: `npm run migration:revert`.
- Seed data (system categories) is itself a migration, so every environment gets identical defaults.
- The `LedgerEntries` table is append-only, enforced by the `TR_LedgerEntries_Immutable` trigger.
