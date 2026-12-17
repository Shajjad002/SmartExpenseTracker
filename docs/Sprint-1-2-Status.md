# Sprint 1–2 status

Legend: ✅ done and verified here · 🟡 done, needs verification on your machine · ⬜ needs an action from you

## Sprint 1 — Foundation
| Item | Status | Notes |
|---|---|---|
| Repo, README, CONTRIBUTING, branch strategy, `.gitignore`, PR template | ✅ | Branch protection must be enabled in GitHub settings ⬜ |
| NestJS project, modules, dependency direction (ports/adapters) | ✅ | |
| ORM + SQL Server | ✅ | TypeORM; see ADR-001 |
| Config via env, validated at startup | ✅ | |
| Swagger/OpenAPI | ✅ | `/api/docs`, non-production |
| Global exception handling (Problem Details + correlation id) | ✅ | |
| Health checks | ✅ | liveness verified by test; readiness needs a DB 🟡 |
| Structured logging | ✅ | pino, auth header redacted |
| Initial migration: Users, UserSettings, Accounts, Categories, Transactions, LedgerEntries + FKs, checks, indexes, audit & concurrency fields | 🟡 | Entity/migration column names verified to match; **SQL itself not executed** (no SQL Server in my sandbox). Run `npm run migration:run` |
| System category seed | 🟡 | Migration `SeedSystemCategories` |
| Backend unit + integration tests | ✅ | 31 passing |
| Lint/format/build/CI workflows | ✅ | lint, prettier, tsc build clean locally; workflows not yet run on GitHub ⬜ |
| Flutter skeleton: Riverpod, Dio, go_router, theme, shared widgets, env config, navigation shell | 🟡 | Written without a Flutter SDK; **never compiled** |
| Flutter tests + CI | 🟡 | 4 test files written, not executed |
| Android emulator run, iOS build on macOS | ⬜ | `tool/setup_platforms.sh` then `flutter run` |

## Sprint 2 — Authentication
| Acceptance criterion | Status |
|---|---|
| Users can register and sign in | ✅ API tested · 🟡 app |
| Expired access tokens can be refreshed securely (rotation, reuse detection, single-flight on client) | ✅ API tested · 🟡 app |
| Logout revokes the refresh token | ✅ API tested |
| Protected endpoints reject unauthenticated requests (global guard, `@Public()` opt-out) | ✅ |
| Password reset + email verification (single-use, hashed tokens, sign-out-everywhere on reset) | ✅ API tested · reset screen 🟡 |
| User profile endpoints (me, settings) | ✅ |
| Splash, onboarding, login, register, forgot/reset password, secure token storage, auth routing | 🟡 |

## Known gaps / decisions for you
1. **Email delivery:** SendGrid adapter is implemented. Configure `MAIL_PROVIDER=sendgrid`, verified `MAIL_FROM`, and `SENDGRID_API_KEY`; local development can continue using console links.
2. **Verification flow:** mobile verification and resend screens plus the `smartexpensetracker://auth` scheme are implemented. Set `AUTH_LINK_BASE_URL` to that scheme or a verified app-link domain and validate links on Android/iOS.
3. **Access tokens are stateless:** a deactivated user keeps access until the token expires (≤15 min); refresh is blocked immediately.
4. `npm audit` reports advisories in transitive dependencies; review before production (CI runs it as non-blocking).
5. Biometric unlock is optional in the plan and deferred.

## UI pass (pastel fintech)
Theme, bottom nav, Home, Analytics and Transactions screens built on mock data — see [UI-Design.md](UI-Design.md). 🟡 not compiled; tests added (`money_test`, `transactions_screen_test`).
