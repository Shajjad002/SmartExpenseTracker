# API Specification (Sprints 1–2)

Base path `/api/v1` (health is version-neutral: `/api/health`). JSON in/out. Interactive docs: `/api/docs` (non-production).

**Errors** use RFC 7807 (`application/problem+json`):
```json
{ "type": "about:blank", "title": "Bad Request", "status": 400, "detail": "One or more validation errors occurred.",
  "instance": "/api/v1/auth/register", "correlationId": "…", "errors": ["password must be longer than or equal to 8 characters"] }
```
Every response carries `x-correlation-id` (send your own to trace a request end-to-end).

**Auth:** `Authorization: Bearer <accessToken>` on every route except those marked *public*. Access tokens last 15 min; refresh tokens 30 days, single-use, rotated.

## Authentication (public)
Rate limit: 10 requests/min/IP per route group (global default 100/min).

| Method | Path | Body | Success | Notes |
|---|---|---|---|---|
| POST | `/auth/register` | `fullName, email, password` | 201 `AuthResult` | 409 if email exists (case-insensitive). Sends verification email. |
| POST | `/auth/login` | `email, password` | 200 `AuthResult` | Generic 401 for bad credentials. Locks 15 min after 5 failures. |
| POST | `/auth/refresh-token` | `refreshToken` | 200 `AuthResult` | Rotates. Replaying a used token revokes the whole session family. |
| POST | `/auth/logout` | `refreshToken` | 204 | Idempotent; revokes the session. |
| POST | `/auth/forgot-password` | `email` | 200 `{message}` | Same response whether or not the email exists. |
| POST | `/auth/reset-password` | `token, newPassword` | 204 | Single use; signs out all sessions. 400 if invalid/expired. |
| POST | `/auth/verify-email` | `token` | 204 | Single use; 400 if invalid/expired. |
| POST | `/auth/resend-verification` | `email` | 200 `{message}` | Same response for unknown, verified, or unverified accounts. Rate limited. |

Password rules: 8–64 chars, at least one letter and one digit.

`AuthResult`:
```json
{ "accessToken": "…", "refreshToken": "…", "tokenType": "Bearer", "expiresIn": 900,
  "user": { "id": "1", "fullName": "Rahim Uddin", "email": "rahim@example.com", "emailVerified": false } }
```
IDs are strings (BIGINT in the database).

## Users (protected)
| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/users/me` | – | 200 profile + `settings` |
| PATCH | `/users/me` | `fullName?` | 200 profile |
| PATCH | `/users/me/settings` | `currencyCode? locale? language? theme? timeZone?` | 200 profile |

`theme ∈ light|dark|system`; `currencyCode` ISO 4217 (default `BDT`); `timeZone` IANA (default `Asia/Dhaka`).

## Health (public)
`GET /api/health` → `{status:"ok"}` · `GET /api/health/ready` → database ping (Terminus format).

---

# Administration (admin role required)

Admin access tokens are issued after login only when the user's email is verified and appears in `ADMIN_EMAILS`. All routes below reject ordinary user tokens with 403.

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/admin/dashboard/summary` | – | `{total, active, verified, transactions}` aggregate counts |
| GET | `/admin/users` | `search?, page?, pageSize?` | `{items, total}` profile/status directory; no transaction details |
| PATCH | `/admin/users/{id}/status` | `{isActive}` | `{id, isActive}`; deactivation revokes refresh sessions |

# Transactions (protected)

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/transactions/{id}/receipt` | `multipart/form-data` field `file` | Receipt metadata |
| GET | `/transactions/{id}/receipt` | – | Private receipt file stream |

Receipt uploads accept valid PDF/JPEG/PNG/WebP files up to 5 MB. Files live under `ATTACHMENT_STORAGE_DIR`; a persistent private volume is required. The API generates its own storage key and never accepts a path from the client.

# Dashboard (protected)

`GET /dashboard?month=YYYY-MM` (month defaults to the current UTC month). All figures are derived per user from posted ledger-backed transactions. **Transfers and voided transactions never count as income or expense.** Currencies are never summed together; every figure is grouped and labelled by ISO currency code.

| Field | Meaning |
|---|---|
| `accounts` | The user's non-archived accounts with their ledger-derived `currentBalance`. |
| `balances` | `[{currency, balance}]` — total account balance for each currency (opening balances + ledger movements), no cross-currency conversion. |
| `currencies` | `[{currency, income, expense, netCashFlow, categories, incomeCategories}]` for the selected month. `categories` is the expense breakdown and `incomeCategories` the income breakdown; each row is `{categoryId, name, icon, color, amount}` (unknown/uncategorised rows have `categoryId: null`, `name: "Uncategorized"`). |
| `trend` | `[{month, currency, income, expense, netCashFlow}]` — a continuous six-month series ending at the selected month, for each currency with posted income/expense activity in that window. |
| `budgets` | The selected month's budgets with `spent` and `thresholdReached` computed against eligible expenses (transfers excluded). |
| `recent` | Up to five latest transactions of the selected month (all types, including voided ones for transparency). |

Amounts are decimal strings with four decimals. Example:

```json
{
  "month": "2026-11",
  "balances": [{ "currency": "BDT", "balance": "85000.0000" }],
  "currencies": [{
    "currency": "BDT", "income": "50000.0000", "expense": "25000.0000", "netCashFlow": "25000.0000",
    "categories": [{ "categoryId": "1", "name": "Food", "icon": "restaurant", "color": "#FF8A1F", "amount": "8000.0000" }],
    "incomeCategories": [{ "categoryId": "2", "name": "Salary", "icon": "payments", "color": "#0E9F6E", "amount": "50000.0000" }]
  }],
  "trend": [{ "month": "2026-11", "currency": "BDT", "income": "50000.0000", "expense": "25000.0000", "netCashFlow": "25000.0000" }],
  "budgets": [{ "id": "1", "name": "Monthly budget", "currency": "BDT", "target": "30000", "spent": "25000.0000", "threshold": 80, "thresholdReached": true }],
  "recent": []
}
```

# Sprint 3 — Accounts & Categories (protected)

Every route requires a Bearer token. The owner is always taken from the token: no request accepts a `userId`, and unknown body fields are rejected with 400. A record that belongs to someone else is reported as **404**, exactly like a missing one. Route ids must be positive integers (otherwise 400).

Money is a **decimal string with 4 decimals** (`"1500.5000"`). Requests may send a string or a JSON number but at most 4 decimals and no exponent form (`1e3` → 400).

## Accounts — `/accounts`
| Method | Path | Body / query | Success | Notes |
|---|---|---|---|---|
| GET | `/accounts` | `?includeArchived=true` | 200 `Account[]` | Sorted by name. Archived hidden by default. |
| GET | `/accounts/{id}` | – | 200 `Account` | |
| POST | `/accounts` | `accountName, accountType, currencyCode?, openingBalance?` | 201 `Account` | `currencyCode` defaults to the user's setting. 409 duplicate name (case-insensitive, per user). |
| PATCH | `/accounts/{id}` | `accountName? accountType? currencyCode? openingBalance? rowVersion?` | 200 `Account` | See rules below. |
| POST | `/accounts/{id}/archive` | – | 200 `Account` | Idempotent. Archived accounts keep history but must not receive new transactions (enforced in Sprint 4). |
| POST | `/accounts/{id}/restore` | – | 200 `Account` | Idempotent. |
| DELETE | `/accounts/{id}` | – | 204 | Soft delete. **409** if the account has any transaction/ledger entry ("archive instead"). |

`accountType ∈ Cash | Bank | Wallet | CreditCard`. `currencyCode` is ISO 4217, uppercase, known to the runtime.

`Account`:
```json
{ "id": "12", "accountName": "Wallet", "accountType": "Cash", "currencyCode": "BDT",
  "openingBalance": "1000.0000", "currentBalance": "1300.1500", "isActive": true,
  "createdAt": "…", "updatedAt": null, "rowVersion": 1 }
```
`currentBalance` is never stored: it is derived per ADR-002 as `OpeningBalance + Σ(Credit) − Σ(Debit)`.

Rules
- Negative `openingBalance` is allowed only for `CreditCard`.
- `currencyCode` and `openingBalance` can change only while the account has no transactions (409 otherwise); re-sending the current values is accepted.
- `rowVersion` (optional) is the value last read; a mismatch returns **409** (lost-update protection). Omit it to update against the latest version.

## Categories — `/categories`
| Method | Path | Body / query | Success | Notes |
|---|---|---|---|---|
| GET | `/categories` | `?type=Income|Expense&includeArchived=true` | 200 `Category[]` | System categories + the caller's own. |
| GET | `/categories/{id}` | – | 200 `Category` | System or own. |
| POST | `/categories` | `name, type, icon?, color?` | 201 `Category` | 409 if the name exists for that type as a system category or one of your own (case-insensitive). |
| PATCH | `/categories/{id}` | `name? icon? color?` | 200 `Category` | `type` is immutable (sending it → 400). |
| POST | `/categories/{id}/archive` / `/restore` | – | 200 `Category` | Idempotent. |
| DELETE | `/categories/{id}` | – | 204 | **409** if any transaction uses it ("archive instead"). |

System (default) categories are read-only: PATCH/archive/DELETE return **403**.
`icon`: `^[a-z0-9_]{1,50}$` (a Material icon name). `color`: `#RRGGBB` or `#RRGGBBAA`.
`Category`: `{ "id","name","type","icon","color","isSystem","isActive" }`.

# Sprint 7 — Reports and savings goals

All routes require a Bearer token and use the authenticated user's records.
Paths below are relative to `/api/v1`.

| Method | Path | Parameters |
|---|---|---|
| GET | `/reports` | `from=YYYY-MM-DD&to=YYYY-MM-DD&period=day\|month\|year` |
| GET | `/reports/export` | Same query, returns a CSV attachment |
| GET | `/planning/goals` | Lists goals and contribution history |
| POST | `/planning/goals` | `name, currency, target` |
| PATCH | `/planning/goals/{id}` | `name?, target?` |
| POST | `/planning/goals/{id}/contributions` | `id` (UUID), `amount` |
| DELETE | `/planning/goals/{id}` | Deletes the goal and its history |

Report dates are inclusive in UTC, with a maximum range of 1831 days. Rows
contain `period, currency, income, expense, net, categories`. Transfers and
voided transactions are excluded. CSV contains period, currency, type,
category and amount columns.

Contributions must be positive decimal strings with up to four decimal places.
Reuse the same UUID and amount when retrying a request. Reusing a UUID with a
different amount returns 409. Goal responses include `saved` and
`contributions`, each with an ID, amount and UTC creation timestamp.
Existing balances from before this feature remain in `saved`.
