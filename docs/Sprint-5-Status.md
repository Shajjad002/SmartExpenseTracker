# Sprint 5 — Dashboard & Analytics

## Delivered

### Backend
- `GET /dashboard?month=YYYY-MM` now returns per-currency figures only and never converts or sums across currencies:
  - `accounts` (ledger-derived `currentBalance`) and `balances` (per-currency total account balance, including negative balances correctly).
  - `currencies[]` with `income`, `expense`, `netCashFlow`, `categories` (expense breakdown) and `incomeCategories` (income breakdown). Each category row resolves the category `name`, `icon` and `color`; missing categories become `"Uncategorized"`.
  - `trend[]` is a continuous six-month series ending at the selected month (zero-filled months) for each currency with non-transfer activity.
  - `budgets[]` adds `spent` and `thresholdReached` for the selected month.
  - `recent` contains up to five transactions from the selected month.
- Transfers and voided transactions are excluded from income, expenses, net cash flow, category breakdowns, trends and budget spending. All values are exact decimal strings derived with BigInt arithmetic.
- Added `CategoriesModule` to `PlanningModule` for category resolution.
- Tests: `dashboard.controller.spec.ts` covers currency isolation, transfer/void exclusion, negative balances, category names, income/expense breakdown separation, continuous trends, per-currency balances, budgets and invalid month handling.

### Mobile
- Added typed `DashboardSummary` models (accounts, balances, currency totals, category breakdowns, trend points, budgets, recent transactions) and a `DashboardSummary` parsing fallback for missing balances.
- Home (`DashboardScreen`) is now fully live:
  - Period selector (previous/next month and date picker) shared with Analytics.
  - Quick-add actions for expense, income and transfer; the centre `+` action in the navigation shell offers all three.
  - Account balance cards per currency, monthly income/expense/net cash flow cards per currency, six-month income-vs-expense grouped bar chart with currency chips, expense category donut breakdown per currency, budget progress, and recent activity with category icons and status.
  - Loading, error/retry, pull-to-refresh and section-level empty states.
- Analytics (`AnalyticsScreen`) replaced its mock data with the live dashboard API:
  - Expenses, Income and Comparison tabs.
  - Currency selector when multiple currencies have activity.
  - Donut breakdown, category rows with amounts and progress, six-month chart and monthly net cash flow breakdown.
- Budgets screen now consumes the typed dashboard model (no raw maps), preserving raw target decimals when editing.
- Removed the unused mock dashboard dataset.
- Added model/date-utility tests (`test/features/dashboard/dashboard_summary_test.dart`).

## Verification

- Backend `npm run build`: passed.
- Backend full `npm run test:all`: passed in this environment (9 suites, 102 tests passing; 2 MongoDB suites skipped without `MONGO_URI`).
- Web-admin build was unaffected.
- Flutter/Dart SDK is not installed on this machine, so `flutter analyze` and `flutter test` were **not** run here. Run them on a machine with Flutter installed:

```sh
cd mobile/smart_expense_tracker
flutter pub get
flutter analyze
flutter test
```
