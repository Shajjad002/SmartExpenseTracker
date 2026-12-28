# Sprint 5–6 status

## Sprint 5

The authenticated dashboard provides per-currency balances, monthly income and expense totals, category breakdowns, recent activity and a continuous six-month trend. Transfers and voided transactions are excluded from income and expense totals. The Flutter screen supports month selection, refresh, and loading, empty and error states.

## Sprint 6

Budget CRUD supports a month, currency, optional expense category and an alert threshold. Spending is calculated from posted expenses in the selected month and currency. Budget alerts are stored once per budget and month, with read status in the mobile inbox. Posting or editing a transaction evaluates thresholds. Opening the dashboard or alert inbox retries evaluation if needed. Changing a budget month resets its alert state.

## Verification

The backend build and in-band tests passed. Dashboard tests cover currency separation, transfers, voids, trends, category totals and threshold claims. SQL migration execution and mobile device tests remain to be verified in an environment with database and Flutter SDK write access. Alert delivery currently uses the in-app inbox.
