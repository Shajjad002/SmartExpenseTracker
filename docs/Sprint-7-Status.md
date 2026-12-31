# Sprint 7 — Reports and Savings Goals

## Implemented

- Authenticated daily, monthly and yearly reports with inclusive UTC date filters.
- Income, expense, net and category totals remain separate by currency. Only posted
  income and expense transactions are included.
- CSV export with spreadsheet formula escaping and native Android/iOS sharing.
- Savings goal creation, editing, deletion, progress and dated contribution history.
- Contributions use a client-generated UUID for retry safety and exact decimal
  arithmetic. Existing goal balances are retained when the migration is applied.
- Mobile reports and goals are available from Profile. Reports are also linked
  from Analytics.

## Verification

Backend build and report/contribution tests passed. The configured MongoDB
Atlas migration was applied and a second run confirmed it was already applied.
There were no existing goals to backfill. Flutter analysis and all 40 tests
passed. MongoDB report and contribution integration tests passed against a
local replica set. Native CSV sharing on Android and iOS remains to be verified
on devices. SQL Server migration execution remains unverified.

Run the following against the intended development database.

```powershell
cd backend
npm run db:migrate:mongodb
npm run test:all -- --runInBand
cd ../mobile/smart_expense_tracker
flutter pub get
flutter analyze
flutter test
```

Verify CSV sharing on Android and iOS. The MongoDB migration initializes missing
goal contribution logs and creates the planning index. SQL Server deployments
use `npm run migration:run` instead.
