# Smart Expense Tracker

Cross-platform personal finance app. **Flutter** (Android + iOS) · **NestJS + TypeScript** API · **SQL Server**.
Full plan: see the development plan; implementation status: [Sprint 1–2](docs/Sprint-1-2-Status.md) · [Sprint 3](docs/Sprint-3-Status.md) · [Sprint 4](docs/Sprint-4-Status.md) · [Sprint 5–6](docs/Sprint-5-6-Status.md) · [Sprint 7](docs/Sprint-7-Status.md).

```
backend/    NestJS API (auth, users, accounts, categories, transactions/ledger, dashboard, budgets, admin, health)
mobile/     Flutter app (smart_expense_tracker/)
database/   DB notes (migrations live in backend/src/database/migrations)
docs/       API spec, ADRs, status
web-admin/  Responsive Vue admin console (auth via allow-listed admin role; demo screens remain)
.github/    CI workflows
```

## Quick start (backend)

For MongoDB, configure `DB_TYPE=mongodb`, `MONGODB_URI` and
`MONGODB_DB_NAME` in `backend/.env`. From `backend`, run
`npm run db:migrate:mongodb` to apply the additive MongoDB migrations.
The SQL Server commands below apply to `DB_TYPE=mssql`.

Prerequisites: Node 20+ (22 recommended), Docker (for SQL Server) or an existing SQL Server.

```bash
# 1. SQL Server + API in containers
cp .env.compose.example .env        # set DB_PASSWORD and JWT_ACCESS_SECRET
# PowerShell equivalent: Copy-Item .env.compose.example .env
docker compose up --build           # API on http://localhost:3001, Swagger at /api/docs

# ...or run the API locally against your own SQL Server
cd backend
cp .env.example .env                # edit DB_*, JWT_ACCESS_SECRET, and ADMIN_EMAILS
npm ci
npm run db:create                   # creates SmartExpenseTrackerDB if missing
npm run migration:run               # schema + system categories
npm run start:dev                   # API on http://localhost:3001
```

Checks: `GET /api/health` (liveness) · `GET /api/health/ready` (database) · Swagger UI `/api/docs` (non-production only).

```bash
cd backend
npm run lint && npm run build && npm run test:all
```

Local email: by default verification/reset links are printed in the API log (`[DEV MAIL]`). To send through SendGrid, configure `MAIL_PROVIDER=sendgrid`, `MAIL_FROM`, and `SENDGRID_API_KEY`. Set `AUTH_LINK_BASE_URL=smartexpensetracker://auth` for app deep links.

## Quick start (mobile)

Prerequisites: Flutter stable, Android Studio (emulator), Xcode (iOS, macOS only).

```bash
cd mobile/smart_expense_tracker
./tool/setup_platforms.sh           # once: generates android/ + ios/, enables debug http
flutter pub get
flutter test
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1   # Android emulator
# iOS simulator: --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

## Quick start (web admin)

Prerequisites: Node 20.19+ or 22.12+ (Vite 8 requirement).

```powershell
cd web-admin
npm install
Copy-Item .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Keep this terminal open while using the app, then open http://localhost:5173/ in a browser on the same computer. If the page times out, check that the terminal still shows Vite as ready; restart the command if that process has stopped.

The API now provides admin-only `/api/v1/admin/dashboard/summary` and `/api/v1/admin/users` endpoints plus user activation controls. Admin role is granted only to verified addresses in `ADMIN_EMAILS`; the admin guard rejects ordinary user tokens. Other admin console sections still use sample data, and plan/billing operations are not implemented.

Production status and required external setup: [Production readiness](docs/Production-Readiness.md).

## Conventions

Sprint 8 verification and beta preparation are documented in
[the beta runbook](docs/Sprint-8-Beta-Runbook.md).
See [CONTRIBUTING.md](CONTRIBUTING.md). Never commit `.env`, keystores, or Firebase config files.
