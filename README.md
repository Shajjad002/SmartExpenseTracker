# Smart Expense Tracker

Cross-platform personal finance app. **Flutter** (Android + iOS) · **NestJS + TypeScript** API · **SQL Server**.
Full plan: see the development plan; implementation status: [Sprint 1–2](docs/Sprint-1-2-Status.md) · [Sprint 3](docs/Sprint-3-Status.md).

```
backend/    NestJS API (auth, users, accounts, categories, health; entities for transactions/ledger)
mobile/     Flutter app (smart_expense_tracker/)
database/   DB notes (migrations live in backend/src/database/migrations)
docs/       API spec, ADRs, status
.github/    CI workflows
```

## Quick start (backend)

Prerequisites: Node 20+ (22 recommended), Docker (for SQL Server) or an existing SQL Server.

```bash
# 1. SQL Server + API in containers
cp .env.compose.example .env        # set DB_PASSWORD and JWT_ACCESS_SECRET
# PowerShell equivalent: Copy-Item .env.compose.example .env
docker compose up --build           # API on http://localhost:3000, Swagger at /api/docs

# ...or run the API locally against your own SQL Server
cd backend
cp .env.example .env                # edit DB_* and JWT_ACCESS_SECRET
npm ci
npm run db:create                   # creates SmartExpenseTrackerDB if missing
npm run migration:run               # schema + system categories
npm run start:dev
```

Checks: `GET /api/health` (liveness) · `GET /api/health/ready` (database) · Swagger UI `/api/docs` (non-production only).

```bash
cd backend
npm run lint && npm run build && npm run test:all
```

Local email: until a real mail provider is wired in, verification/reset links are printed in the API log (`[DEV MAIL]`) in non-production.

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

## Conventions
See [CONTRIBUTING.md](CONTRIBUTING.md). Never commit `.env`, keystores, or Firebase config files.
