# Sprint 3 — Accounts & Categories

Legend: ✅ verified in the authoring sandbox · 🟡 written, needs verification on your machine · ⬜ needs an action from you

## How much was actually verified
The sandbox had **no network**, so `npm ci` and the Flutter SDK were unavailable. That limits what I could run:

| Check | Result |
|---|---|
| Syntax of all 68 backend TS files (TypeScript transpile) | ✅ |
| Money/currency utilities executed with real assertions | ✅ |
| **Real** `AccountsService` / `CategoriesService` run against the in-memory repositories (framework decorators stubbed): 21 scenario groups covering ownership isolation, duplicates, balance derivation, locks after activity, optimistic concurrency, archive/restore/delete rules, system-category protection | ✅ |
| Dart money algorithm (parse/format) — ported 1:1 to Python and checked | ✅ |
| `tsc` type-check, ESLint, Prettier, **Jest HTTP tests** (DTO validation, guards, status codes, JSON shapes) | 🟡 never executed |
| TypeORM adapters + new migration (SQL) | 🟡 never run against SQL Server |
| All Flutter code and tests | 🟡 never compiled (same as Sprint 1–2) |

**First commands to run:**
```bash
cd backend && npm ci && npm run format && npm run lint && npm run build && npm run test:all
npm run migration:run          # applies AccountsCategoriesConstraints
cd ../mobile/smart_expense_tracker && dart format lib test && flutter analyze && flutter test
```
Expect a few small fixes (Prettier formatting, a type nit) — I could not compile anything against the real dependencies.

## Plan acceptance criteria
| Criterion | Status |
|---|---|
| A user can manage multiple accounts and categories | ✅ service logic · 🟡 HTTP/app |
| A user cannot access another user's records | ✅ service logic (get/update/archive/restore/delete → 404) · 🟡 HTTP test written |

## Backend delivered
- `accounts/` and `categories/`: port → TypeORM adapter → service → controller, same pattern as Sprint 2; bound in `PersistenceModule`.
- Ownership is part of every query (`WHERE UserId = …`); the owner comes from the JWT only.
- Account balance is **derived** from the ledger (ADR-002), via one grouped query for the whole list (no N+1), summed with exact BigInt arithmetic.
- Migration `1794960003000`: unique names (accounts per user among non-deleted; categories per user+type; system names) and an index for the "has activity" check.
- Hardening of a Sprint 1 file: `AccountEntity.openingBalance` now has a transformer, because the `mssql` driver returns `DECIMAL` as a JS number although the entity typed it as `string`.

## Mobile delivered
Accounts tab (per-currency totals, archived section, pull-to-refresh), account form, categories screen (Expense/Income tabs, default vs custom vs archived), category form (icon + colour pickers), reusable `showAccountPicker` / `showCategoryPicker` / `PickerField` for Sprint 4. Entry points: Accounts tab → 🏷 icon, Settings → Categories. Per-user providers reset when another user signs in.

## Decisions I made (please confirm or change)
1. **Delete vs archive.** Accounts/categories with transactions can't be deleted (409) — archive instead. Unused ones can be deleted (accounts: soft delete; categories: hard delete).
2. **Immutable after activity:** account currency and opening balance. Category `type` is always immutable.
3. **Negative opening balance** only for credit cards.
4. **Unique names are case-insensitive**, relying on SQL Server's default collation. Archived accounts still reserve their name.
5. **Balance formula and reversals.** ADR-002 says "over non-reversed entries". The query sums *all* entries, which is correct if a reversal is posted as an opposite entry (original + reversal net to zero). If Sprint 4 posts reversals differently, revisit `getMovementTotals` and tighten the ADR wording.
6. **Currency list in the app** is a short fixed set (BDT, USD, EUR, GBP, INR, AED); the app assumes 2 decimal places, so zero/three-decimal currencies (JPY, KWD) are not offered yet.
7. Account currency defaults to the user's `UserSettings.currencyCode` (BDT).

## Known gaps / for Sprint 4
- "Account details and ledger" screen needs transactions → Sprint 4.
- Sprint 4's posting code **must** inside its DB transaction re-check that the account is active and not deleted (and, for currency changes, that no race exists with `PATCH`).
- Free-tier account limits are not enforced (commercial phase).
- No default account is created at registration.
