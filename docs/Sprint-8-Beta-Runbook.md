# Sprint 8 — MVP testing and beta

## Verification on 2026-12-29

- Backend build, lint and formatting passed. All 129 tests passed, including
  MongoDB integration tests against a disposable local replica set.
- Flutter analysis passed with informational notices. All 40 tests passed,
  including report control labeling and Android touch target checks.
- A temporary local API passed liveness and database readiness checks.
- The report aggregation benchmark processed 25,000 synthetic transactions
  in a median of 30 ms on the verification machine. This excludes database
  and network time.
- Android SDK and macOS/Xcode device checks were unavailable locally.
  A hosted staging deployment and signed beta distribution still need
  project infrastructure and signing access.

## Automated checks

Run backend checks from `backend` against a disposable MongoDB replica set.
Mongo integration suites create and remove randomly named test databases.
Never point `MONGO_TEST_URI` at the live application database.

```powershell
npm ci
npm run lint
npm run format:check
npm run build
npm run test:smoke
$env:MONGO_TEST_URI = 'mongodb://127.0.0.1:27018/?replicaSet=rs0'
$env:NODE_OPTIONS = '--experimental-vm-modules'
npm run test:all -- --runInBand
Remove-Item Env:MONGO_TEST_URI
Remove-Item Env:NODE_OPTIONS
```

The backend CI workflow also runs the Mongo integration suites. From
`mobile/smart_expense_tracker`, run `flutter pub get`,
`dart format --output=none --set-exit-if-changed lib test`,
`flutter analyze --no-fatal-infos` and `flutter test`.

Run `npm run benchmark:reports` from `backend` to measure report aggregation
on a synthetic dataset.

## Staging acceptance

Deploy the API to an approved staging environment with an isolated MongoDB
database, private receipt storage and staging email settings. Apply the
MongoDB migration using the staging configuration. Set
`STAGING_API_BASE_URL` to the HTTPS URL ending in `/api/v1` and run
`npm run smoke:staging` from `backend`. The smoke check verifies liveness
and database readiness and prints response times.

Run the **Beta candidate verification** workflow manually with the staging
URL. It checks readiness, runs mobile tests, builds an internal debug APK
and checks an unsigned iOS simulator build. The debug APK is for internal
testing. Store or TestFlight distribution requires separately configured
release signing and approval.

## Device acceptance checklist

- Register, verify email, sign in, refresh the session and reset a password.
- Create accounts in two currencies. Post income, expenses and transfers.
  Confirm balances and reports reconcile and voided entries are excluded.
- Create a budget and check the threshold alert appears only once.
- Create a savings goal, add a contribution and verify its history. Retry
  the same request and confirm the balance is unchanged.
- Filter reports across month and year boundaries. Share the CSV on Android
  and iOS and inspect its contents.
- Sign in as a second user and confirm accounts, reports and goals are isolated.
- Check screen reader labels, focus order, text scaling, touch targets and
  contrast on both platforms. Record device and OS versions.
- Measure cold start and report response time with representative data.
  Record the dataset size, latency and any regressions.

## Beta sign-off

Record the build commit, staging environment, test results, known issues
and reviewer. Collect feedback through the project support channel and
prioritize blockers before distribution. Release only after device checks
and the staging acceptance checklist pass.
