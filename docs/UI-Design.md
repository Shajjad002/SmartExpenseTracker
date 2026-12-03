# UI design — pastel fintech

Reference: `Pastel_Fintech_Expense_Tracker_Dashboard_1.png` (purple primary, lavender background, white soft-shadow cards, orange accent).

| Token | Value | Use |
|---|---|---|
| primary | `#6D3BF2` | buttons, active nav, charts |
| background | `#F4F2FF` | scaffold |
| income / expense | `#0E9F6E` / `#EF4444` | amounts |
| accent | orange `#FF8A1F`, pink, blue, violet | category colours |

Code: `core/theme/app_colors.dart`, `app_theme.dart`; reusable pieces in `features/dashboard/presentation/widgets/ui_kit.dart` (SoftCard, SectionHeader, CategoryIcon, TransactionTile, DonutChart, Sparkline).

## Screens built
- **Home** (`/home`): greeting, gradient balance card (hide/show), quick overview, savings goal, recent transactions.
- **Analytics** (`/analytics`): Expenses tab with donut, legend, total, per-category bars. Income/Comparison tabs are placeholders (Sprint 7).
- **Transactions** (`/analytics/transactions`): working search + All/Income/Expense filters, total expenses footer.
- Bottom bar: Home · Analytics · (+) · Accounts · Settings. (+) is a stub until Sprint 4.
- Auth screens pick up the new theme automatically (pill buttons, white rounded fields).

## Caveats
- **All figures come from `features/dashboard/data/mock_data.dart`.** Money is integer minor units. Replace with repositories when the transaction/report APIs exist (Sprints 4–5).
- Currency symbol is a constant (`$`); bind to the user's `CurrencyCode` setting later.
- Light theme only (dark mode deferred). Charts are custom-painted (no fl_chart yet) — swap when real data needs tooltips/animation.
- Never compiled: written without a Flutter SDK. Run `flutter analyze` and `flutter test` first.
