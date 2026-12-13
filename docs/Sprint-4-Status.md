# Sprint 4 — Transactions and Ledger

## Delivered

- Authenticated transaction create, list, detail, edit, and void endpoints. Ownership comes from the JWT and is applied to every read/write.
- Income, expense, and transfer postings use a single SQL Server transaction. Transfers debit and credit their accounts atomically.
- Account rows are locked before posting; archived/deleted or foreign accounts are rejected. Account currency/opening-balance edits now serialize against posting and recheck activity while holding the same lock.
- Exact decimal strings are used for posted amounts. Account balances continue to derive from ledger entries.
- Idempotency keys return the original transaction on retries, including concurrent duplicate submissions. Ledger entry keys are unique per user.
- Edits and voids append opposite-side ledger entries and preserve the original transaction and postings. Optimistic row versions protect edits.
- Transaction list supports type, account, category, date range, search, and pagination filters.
- Mobile can create income/expense and same-currency transfers, browse transactions, search the loaded page, filter by type, and void a posted transaction.
- Added indexes for the ledger history and transaction list, plus a unique constraint preventing multiple reversals of one posting.

## Deferred integration

- Receipt upload metadata and binary storage are not wired because this repository has no configured storage provider or upload contract. The API currently accepts no client-controlled file path or storage key.
- Cross-currency transfer accounting is supported by the backend when the client supplies destination amount and exchange rate. The current mobile transfer form only permits same-currency transfers; it does not guess exchange rates.
- Mobile transaction editing is available for posted transactions and sends the current row version for optimistic concurrency.
- Receipt attachment remains deferred until a storage provider and upload contract are selected. The API does not accept client-controlled storage paths.

## Local verification

Dependencies are not installed in this workspace (`backend/node_modules` and Flutter SDK are absent), so compilation, SQL Server migration execution, and device checks still need to run in an environment with those tools and a configured database.

```sh
cd backend && npm ci && npm run build && npm run test:all
npm run migration:run
cd ../mobile/smart_expense_tracker && dart format lib && flutter analyze && flutter test
```
