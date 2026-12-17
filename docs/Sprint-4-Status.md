# Sprint 4 — Transactions and Ledger

## Delivered

- Authenticated transaction create, list, detail, edit, and void endpoints. Ownership comes from the JWT and is applied to every read/write.
- Income, expense, and transfer postings use a single SQL Server transaction. Transfers debit and credit their accounts atomically.
- Account rows are locked before posting; archived/deleted or foreign accounts are rejected. Account currency/opening-balance edits now serialize against posting and recheck activity while holding the same lock.
- Exact decimal strings are used for posted amounts. Account balances continue to derive from ledger entries.
- Idempotency keys return the original transaction on retries, including concurrent duplicate submissions. Ledger entry keys are unique per user.
- Edits and voids append opposite-side ledger entries and preserve the original transaction and postings. Optimistic row versions protect edits.
- Transaction list supports type, account, category, date range, search, and pagination filters.
- Mobile can create income/expense and same- or cross-currency transfers, browse/edit/void transactions, and attach or replace a receipt.
- Added indexes for the ledger history and transaction list, plus a unique constraint preventing multiple reversals of one posting.

## Deferred integration

- Receipt upload uses an authenticated multipart endpoint and private filesystem storage; metadata stores only a generated key, MIME type, and sanitized filename. Files are limited to valid PDF/JPEG/PNG/WebP and 5 MB. Deployments must mount a persistent private volume at `ATTACHMENT_STORAGE_DIR`.
- Cross-currency transfer UI now requires a user-entered exchange rate and computes the destination amount to four decimals. It does not fetch or invent a rate.
- Mobile transaction editing is available for posted transactions and sends the current row version for optimistic concurrency.
- Receipt storage currently uses a private mounted filesystem. Production deployments with multiple API replicas should use shared persistent storage or replace this adapter with the selected object store.

## Local verification

Backend and web-admin production builds pass, and Flutter dependencies resolved successfully. Static Flutter analysis reports no source errors; it exits non-zero because the installed Flutter 3.47 SDK reports deprecated `material.dart` package infos across the app and Dart telemetry cannot update a protected user-profile file. SQL Server migration execution and Android/iOS device checks remain outstanding.

```sh
cd backend && npm ci && npm run build && npm run test:all
npm run migration:run
cd ../mobile/smart_expense_tracker && dart format lib && flutter analyze && flutter test
```
