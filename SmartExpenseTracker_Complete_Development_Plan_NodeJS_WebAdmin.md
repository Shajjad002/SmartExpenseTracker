# Smart Expense Tracker

## Complete Mobile Application Development Plan

**Product objective:** Portfolio + Commercial Product\
**Platforms:** Android + iOS + Responsive Web Admin Panel\
**Mobile:** Flutter + Dart\
**Backend:** Node.js 22+ with TypeScript and NestJS\
**Database:** Microsoft SQL Server\
**Architecture:** Clean Architecture, feature-based mobile architecture\
**Document version:** 1.2 (Node.js backend + Web Admin Panel)\
**Date:** 26 November 2026

------------------------------------------------------------------------

## 1. Executive Summary

Smart Expense Tracker is a cross-platform personal finance application
that helps individuals manage income, expenses, accounts, budgets,
savings goals, recurring transactions, and financial reports. The
product will provide a secure financial dashboard, offline transaction
support, notifications, and optional AI-powered insights.

The project should be developed as a production-oriented portfolio
project with a clear path to commercial release.

### Product goals

-   Make personal income and expense tracking simple.
-   Support multiple financial accounts and currencies.
-   Provide useful budgets, savings goals, and reports.
-   Protect each user's financial data.
-   Support Android and iOS from one Flutter codebase.
-   Provide reliable offline transaction capture and synchronization.
-   Offer premium features without restricting access to users' existing
    financial records.

### Success criteria

-   Users can register, sign in, and securely manage their own data.
-   Income, expense, and transfer operations maintain correct account
    balances.
-   Dashboard and reports reconcile with the underlying ledger.
-   Offline-created transactions synchronize without duplication.
-   Core workflows pass automated tests on Android and iOS.
-   The application can be deployed to staging and production
    environments.

------------------------------------------------------------------------

## 2. Scope and Release Strategy

### MVP scope

The first usable release should include:

1.  Registration, login, password reset, and secure token management.
2.  Accounts and categories.
3.  Income, expense, and account-transfer transactions.
4.  Dashboard and basic analytics.
5.  Monthly and category budgets.
6.  Savings goals.
7.  Basic reports and CSV export.
8.  Testing, staging deployment, and beta release.

### Post-MVP scope

-   Recurring transactions and scheduled processing.
-   Push notifications.
-   Offline-first synchronization.
-   PDF and advanced Excel exports.
-   AI financial insights.
-   Family sharing.
-   Subscription and premium features.
-   Commercial production operations.

### Out of scope for the initial MVP

-   Direct bank account aggregation.
-   Automatic payment initiation.
-   Investment trading.
-   Lending or credit scoring.
-   Tax advice.
-   Arbitrary AI-generated SQL execution.

------------------------------------------------------------------------

## 3. Technology Stack

  -----------------------------------------------------------------------
  Layer                               Recommended technology
  ----------------------------------- -----------------------------------
  Mobile                              Flutter + Dart

  Mobile state management             Riverpod

  Navigation                          go_router

  HTTP client                         Dio

  Local database                      SQLite using Drift

  Secure token storage                flutter_secure_storage

  Charts                              fl_chart

  Backend                             Node.js 22+ with TypeScript and NestJS

  ORM                                 Prisma ORM (verify SQL Server adapter support; use TypeORM if needed)

  Database                            SQL Server

  Validation                          class-validator + class-transformer

  Authentication                      NestJS authentication module with Argon2id and JWT
                                      secure identity implementation; JWT
                                      access tokens and rotating refresh
                                      tokens

  Background jobs                     BullMQ + Redis (optional, when background jobs are required)

  Push notifications                  Firebase Cloud Messaging

  File storage                        Azure Blob Storage or compatible
                                      object storage

  Caching                             Redis, when justified

  API documentation                   OpenAPI / Swagger

  Backend tests                       Jest, Supertest, NestJS testing utilities

  Mobile tests                        flutter_test, integration_test

  Load testing                        k6

  CI/CD                               GitHub Actions

  Deployment                          Docker and cloud hosting

  Monitoring                          Structured logs, health checks, and
                                      crash/error monitoring
  -----------------------------------------------------------------------

Use supported stable package versions and verify compatibility before
upgrading dependencies.

------------------------------------------------------------------------

## 4. User Roles and Personas

### Personal user

-   Manages personal accounts and transactions.
-   Creates budgets and savings goals.
-   Reviews reports and notifications.

### Premium user

-   Uses advanced reports and exports.
-   Uses additional account and budget capacity.
-   Uses AI insights and optional family features.

### Platform administrator

-   Manages subscription plans and platform configuration.
-   Reviews operational metrics and support cases.
-   Does not automatically receive access to users' private financial
    records.

------------------------------------------------------------------------

## 5. Functional Modules

  -----------------------------------------------------------------------
  Module                  Features                Release
  ----------------------- ----------------------- -----------------------
  Authentication          Registration, login,    MVP
                          password reset, email   
                          verification, refresh   
                          tokens                  

  Dashboard               Balance, income,        MVP
                          expenses, savings,      
                          charts, recent activity 

  Accounts                Cash, bank, wallet,     MVP
                          credit card, account    
                          balances                

  Categories              Default and custom      MVP
                          income/expense          
                          categories              

  Transactions            Income, expense,        MVP
                          transfer, edit, search, 
                          attachments             

  Budgets                 Monthly and category    MVP
                          limits, progress,       
                          alerts                  

  Savings goals           Target, contributions,  MVP
                          progress, target date   

  Reports                 Date range, category    MVP
                          analysis,               
                          income/expense, CSV     
                          export                  

  Recurring transactions  Schedules and           Post-MVP
                          occurrence processing   

  Notifications           Budget alerts,          Post-MVP
                          reminders, push         
                          notifications           

  Offline support         Local storage, sync     Post-MVP
                          queue, conflict         
                          handling                

  AI assistant            Natural-language        Post-MVP
                          summaries and           
                          recommendations         

  Subscription            Free and premium plans, Commercial
                          billing integration     
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 6. UI Screens and Navigation

### 6.1 Authentication

-   Splash screen
-   Onboarding
-   Registration
-   Login
-   Forgot password
-   Password reset
-   Email/OTP verification, depending on selected identity workflow
-   Biometric unlock (optional, after initial authentication)

### 6.2 Main navigation

Recommended bottom navigation:

1.  Home
2.  Activity
3.  Add transaction (prominent action)
4.  Reports
5.  Profile

### 6.3 Dashboard

Display:

-   Total balance across selected accounts.
-   Total income for selected period.
-   Total expenses for selected period.
-   Net cash flow / savings.
-   Income versus expense trend.
-   Expense category breakdown.
-   Budget progress.
-   Recent transactions.
-   Quick-add actions.
-   Period selector.

Clearly label whether a displayed figure is an account balance, income,
expense, or net cash flow. Do not treat transfers as income or expense.

### 6.4 Transactions

Screens:

-   Transaction list
-   Add expense
-   Add income
-   Transfer between accounts
-   Transaction details
-   Edit transaction
-   Search and filters
-   Receipt attachment

Filters should include date range, account, category, type, and amount
range.

### 6.5 Accounts and categories

-   Account list
-   Add/edit account
-   Account details and ledger
-   Category list
-   Add/edit category
-   Archive category

### 6.6 Budgets

-   Budget overview
-   Create/edit budget
-   Category budget limits
-   Budget progress
-   Budget history
-   Alert settings

### 6.7 Savings goals

-   Goals overview
-   Create/edit goal
-   Goal details
-   Add contribution
-   Contribution history

### 6.8 Reports

-   Daily, weekly, monthly, and yearly summaries
-   Income versus expense
-   Category breakdown
-   Account activity
-   Budget performance
-   Savings progress
-   CSV export in MVP; PDF/Excel in later releases

### 6.9 Profile and settings

-   Profile
-   Currency and locale
-   Language
-   Theme
-   Notification preferences
-   Security and biometric settings
-   Data export
-   Account deletion
-   Subscription
-   Privacy policy and terms

------------------------------------------------------------------------

## 7. Business Rules

### 7.1 Transaction types

Use explicit transaction types:

-   Income
-   Expense
-   Transfer

Store monetary amounts as positive values. The transaction type
determines the financial direction.

### 7.2 Account balance rules

-   Income increases the destination account.
-   Expense decreases the source account.
-   Transfer decreases the source account and increases the destination
    account.
-   A transfer is not income or expense in reports.
-   A transfer must have distinct source and destination accounts.
-   All related ledger postings must succeed or fail atomically.

### 7.3 Editing and deletion

For posted financial records, do not silently overwrite ledger history.
Create reversal entries and replacement postings. Deletion should be a
controlled void/reversal operation, subject to product policy and audit
requirements.

### 7.4 Budgets

-   Budgets have a start date and end date.
-   A category budget measures eligible expenses for that category and
    period.
-   Transfers are excluded.
-   Refund handling must be explicitly defined; recommended approach is
    to record refunds as linked income/expense reversals or a dedicated
    refund transaction type.
-   Alert thresholds should be configurable, with sensible defaults such
    as 50%, 75%, 90%, and 100%.

### 7.5 Recurring transactions

-   Support daily, weekly, monthly, yearly, and custom schedules.
-   Store the schedule timezone.
-   Each scheduled occurrence must have a unique idempotency key.
-   Failed processing should be retried safely.
-   Never create duplicate occurrences when a background job runs more
    than once.

### 7.6 Multi-currency

-   Store currency using ISO 4217 codes (for example, BDT, USD, EUR).
-   An account has a currency.
-   A transaction records its transaction currency and amount.
-   Cross-currency transfers must store source amount, destination
    amount, exchange rate, and rate timestamp.
-   Do not sum different currencies without conversion using a defined
    exchange-rate policy.
-   Start with BDT as the default currency while supporting future
    multi-currency expansion.

------------------------------------------------------------------------

## 8. Database Design

Database name: `SmartExpenseTrackerDB`

Use normalized relational tables and enforce user ownership at the
database and application layers.

### 8.1 Core tables

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  Users                               User identity and profile

  UserSettings                        Currency, locale, theme,
                                      preferences

  RefreshTokens                       Hashed refresh tokens, expiry,
                                      revocation

  Accounts                            Cash, bank, wallet, credit-card
                                      accounts

  Categories                          System and user-defined categories

  Transactions                        Transaction business records

  LedgerEntries                       Immutable account debit/credit
                                      postings

  TransactionAttachments              Receipt metadata and storage
                                      references

  Budgets                             Budget period and overall limit

  BudgetCategories                    Category-specific limits

  SavingsGoals                        Target and goal details

  SavingsContributions                Goal contribution history

  RecurringTransactions               Recurring transaction templates

  RecurringOccurrences                Generated and processed occurrences

  Notifications                       In-app notification records

  Devices                             Device registration and push token

  SubscriptionPlans                   Available product plans

  UserSubscriptions                   User subscription state

  AuditLogs                           Security and important activity
                                      events

  ExchangeRates                       Currency conversion rates, if
                                      multi-currency is enabled
  -----------------------------------------------------------------------

### 8.2 Relationship overview

``` mermaid
erDiagram
    Users ||--o{ Accounts : owns
    Users ||--o{ Categories : creates
    Users ||--o{ Transactions : records
    Users ||--o{ Budgets : creates
    Users ||--o{ SavingsGoals : creates
    Users ||--o{ RefreshTokens : has
    Users ||--o{ Devices : registers
    Accounts ||--o{ Transactions : references
    Categories ||--o{ Transactions : classifies
    Transactions ||--o{ LedgerEntries : posts
    Transactions ||--o{ TransactionAttachments : has
    Budgets ||--o{ BudgetCategories : includes
    Categories ||--o{ BudgetCategories : assigned
    SavingsGoals ||--o{ SavingsContributions : receives
    RecurringTransactions ||--o{ RecurringOccurrences : generates
```

### 8.3 Key entity fields

#### Users

-   Id (BIGINT, PK)
-   FullName
-   Email (unique)
-   PasswordHash / identity-managed credentials
-   IsActive
-   EmailVerifiedAt
-   CreatedAt
-   UpdatedAt

#### Accounts

-   Id (BIGINT, PK)
-   UserId (FK)
-   AccountName
-   AccountType
-   CurrencyCode
-   OpeningBalance
-   IsActive
-   CreatedAt
-   UpdatedAt
-   RowVersion

#### Categories

-   Id (BIGINT, PK)
-   UserId (nullable for system categories)
-   Name
-   Type (Income / Expense)
-   Icon
-   Color
-   IsSystem
-   IsActive

#### Transactions

-   Id (BIGINT, PK)
-   UserId (FK)
-   AccountId (FK)
-   CategoryId (nullable FK for transfers, according to model)
-   TransactionType
-   Amount DECIMAL(19,4)
-   CurrencyCode
-   TransactionDate
-   Description
-   ReferenceNumber
-   Status
-   CreatedAt
-   UpdatedAt
-   RowVersion

Transfers should reference source and destination accounts, either
through explicit transfer fields or a dedicated transfer aggregate.
Avoid representing one transfer as ordinary income and expense in
reporting.

#### LedgerEntries

-   Id (BIGINT, PK)
-   UserId (FK)
-   TransactionId (FK)
-   AccountId (FK)
-   EntrySide (Debit / Credit)
-   Amount DECIMAL(19,4)
-   CurrencyCode
-   PostedAt
-   ReversalOfEntryId (nullable)
-   IdempotencyKey

Define the debit/credit convention consistently for each account type.
For a simple personal cash ledger, the application can calculate balance
from signed account movements, but the ledger representation must be
consistent and documented.

#### Budgets

-   Id (BIGINT, PK)
-   UserId (FK)
-   Name
-   StartDate
-   EndDate
-   CurrencyCode
-   TotalLimit
-   IsActive

#### BudgetCategories

-   Id (BIGINT, PK)
-   BudgetId (FK)
-   CategoryId (FK)
-   LimitAmount

#### SavingsGoals

-   Id (BIGINT, PK)
-   UserId (FK)
-   Name
-   TargetAmount
-   CurrencyCode
-   TargetDate
-   Status

#### SavingsContributions

-   Id (BIGINT, PK)
-   SavingsGoalId (FK)
-   AccountId (FK)
-   Amount
-   ContributionDate
-   Notes

### 8.4 Common audit fields

For applicable tables:

``` sql
CreatedAt       DATETIME2 NOT NULL
CreatedBy       BIGINT NULL
UpdatedAt       DATETIME2 NULL
UpdatedBy       BIGINT NULL
IsDeleted       BIT NOT NULL DEFAULT 0
RowVersion      ROWVERSION
```

Use UTC for server timestamps. Preserve the user's timezone preference
for display and recurring schedules.

### 8.5 Data and indexing standards

-   Use `DECIMAL(19,4)` for financial amounts; never use `FLOAT` for
    money.
-   Use `DATETIME2` for timestamps and `DATE` for date-only periods.
-   Add foreign keys and check constraints.
-   Add a unique index on normalized user email.
-   Index Transactions by `(UserId, TransactionDate)`.
-   Index Transactions by `(UserId, AccountId, TransactionDate)`.
-   Index Transactions by `(UserId, CategoryId, TransactionDate)`.
-   Index ledger records by `(UserId, AccountId, PostedAt)`.
-   Add unique constraints for recurring occurrence identity and
    idempotency keys.
-   Use row-version concurrency checks for updates.
-   Consider partitioning only after measured data volume justifies it.

------------------------------------------------------------------------

## 9. Backend API Architecture

Use Node.js 22+ with TypeScript and NestJS with Clean Architecture.

### 9.1 Layer responsibilities

**API layer** - Controllers or minimal API endpoints - Authentication
and authorization - Middleware - Request/response contracts - API
versioning and OpenAPI

**Application layer** - Use cases - Commands and queries - Validators -
DTOs - Interfaces - Authorization/business orchestration

**Domain layer** - Entities - Value objects - Domain rules - Domain
events - Financial invariants

**Infrastructure layer** - ORM persistence - Repository
implementations - Identity/token services - File storage - Notification
providers - Background processing - External AI provider integration

### 9.2 API routes

Base path: `/api/v1`

  Module                   Route
  ------------------------ ---------------------------
  Authentication           `/auth`
  Users                    `/users`
  Accounts                 `/accounts`
  Categories               `/categories`
  Transactions             `/transactions`
  Budgets                  `/budgets`
  Savings goals            `/savings-goals`
  Reports                  `/reports`
  Recurring transactions   `/recurring-transactions`
  Notifications            `/notifications`
  Settings                 `/settings`
  Subscriptions            `/subscriptions`
  AI assistant             `/ai`

### 9.3 Authentication endpoints

  Method   Endpoint                  Purpose
  -------- ------------------------- -------------------------
  POST     `/auth/register`          Register
  POST     `/auth/login`             Login
  POST     `/auth/refresh-token`     Rotate refresh token
  POST     `/auth/logout`            Revoke refresh token
  POST     `/auth/forgot-password`   Start password reset
  POST     `/auth/reset-password`    Complete password reset
  POST     `/auth/verify-email`      Verify email

### 9.4 Transaction endpoints

  ----------------------------------------------------------------------------------
  Method                  Endpoint                           Purpose
  ----------------------- ---------------------------------- -----------------------
  GET                     `/transactions`                    Paginated list

  GET                     `/transactions/{id}`               Details

  POST                    `/transactions`                    Create income/expense

  PUT                     `/transactions/{id}`               Update, subject to
                                                             posting/reversal rules

  POST                    `/transactions/{id}/void`          Reverse/void posted
                                                             transaction

  POST                    `/transactions/transfers`          Create transfer

  GET                     `/transactions/summary`            Summary

  POST                    `/transactions/{id}/attachments`   Upload receipt
  ----------------------------------------------------------------------------------

Use pagination, sorting, filtering, and date-range constraints on list
endpoints.

### 9.5 Dashboard and report endpoints

  Method   Endpoint                        Purpose
  -------- ------------------------------- -----------------------
  GET      `/reports/dashboard`            Dashboard summary
  GET      `/reports/income-expense`       Income versus expense
  GET      `/reports/category-breakdown`   Category analysis
  GET      `/reports/monthly-trend`        Monthly trend
  GET      `/reports/budget-summary`       Budget summary
  GET      `/reports/savings-summary`      Savings summary
  GET      `/reports/export`               Export report

### 9.6 Example dashboard response

``` json
{
  "currency": "BDT",
  "period": "2026-11",
  "totalBalance": 85000.00,
  "totalIncome": 50000.00,
  "totalExpense": 25000.00,
  "netCashFlow": 25000.00,
  "topExpenseCategories": [
    {
      "category": "Food",
      "amount": 8000.00,
      "percentage": 32
    },
    {
      "category": "Transport",
      "amount": 5000.00,
      "percentage": 20
    }
  ]
}
```

The values above are illustrative. Define whether totals are
account-specific or consolidated, and only aggregate across currencies
after applying a documented conversion policy.

### 9.7 Standard response and error handling

A consistent response envelope may be used:

``` csharp
public class BaseResponse<T>
{
    public bool IsSuccessful { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
}
```

For validation and unexpected errors, use a consistent error contract
(preferably Problem Details for HTTP errors). Include correlation IDs
and avoid exposing internal exception details.

### 9.8 Backend engineering requirements

-   Global exception middleware.
-   class-validator + class-transformer.
-   Structured logging and correlation IDs.
-   API versioning.
-   Rate limiting.
-   Health checks.
-   OpenAPI documentation.
-   SQL Server ORM migrations.
-   Explicit transaction boundaries for financial posting.
-   Idempotency for transaction creation and transfers.
-   Authorization and ownership checks on every user-owned resource.
-   Optimistic concurrency where appropriate.

### 9.3 Recommended NestJS implementation

Use feature modules with controller -> application service/use case -> domain rules -> repository interface -> SQL Server adapter. Keep financial posting and transfer operations inside a single database transaction.

**Recommended backend packages:** `@nestjs/config`, `@nestjs/jwt`, `@nestjs/passport` (or a documented Nest authentication strategy), `class-validator`, `class-transformer`, `@nestjs/swagger`, `@nestjs/throttler`, `helmet`, `nestjs-pino`/Pino, `argon2`, and the selected SQL Server ORM/driver. Use BullMQ + Redis only when recurring jobs or notification queues need it.

**ORM note:** Prisma's SQL Server support and adapter requirements vary by release. Verify the exact version against current official documentation before committing. If it does not support the required SQL Server features, use TypeORM or MikroORM with a supported SQL Server driver. Keep persistence behind repository interfaces so the choice does not leak into domain logic.

Suggested backend structure:

```text
backend/smart-expense-api/
├── prisma/                 # schema/migrations/seed if Prisma is selected
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   ├── common/             # guards, pipes, filters, interceptors, decorators
│   ├── database/           # ORM module and connection service
│   ├── auth/
│   ├── users/
│   ├── accounts/
│   ├── categories/
│   ├── transactions/
│   ├── ledger/
│   ├── budgets/
│   ├── savings-goals/
│   ├── reports/
│   ├── recurring-transactions/
│   ├── notifications/
│   ├── attachments/
│   └── subscriptions/
├── test/                   # unit and e2e tests
├── Dockerfile
├── package.json
└── tsconfig.json
```

Example scripts (adapt migration commands to the selected ORM):

```json
{
  "scripts": {
    "start:dev": "nest start --watch",
    "build": "nest build",
    "lint": "eslint \"src/**/*.ts\"",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```

------------------------------------------------------------------------

## 10. Flutter Mobile Architecture

Use feature-first Clean Architecture.

``` text
smart_expense_tracker/
├── android/
├── ios/
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
├── lib/
│   ├── main.dart
│   ├── app.dart
│   ├── core/
│   │   ├── constants/
│   │   ├── network/
│   │   ├── errors/
│   │   ├── routing/
│   │   ├── theme/
│   │   ├── storage/
│   │   └── utils/
│   ├── shared/
│   │   ├── widgets/
│   │   ├── models/
│   │   └── services/
│   └── features/
│       ├── authentication/
│       │   ├── data/
│       │   ├── domain/
│       │   └── presentation/
│       ├── dashboard/
│       ├── transactions/
│       ├── accounts/
│       ├── categories/
│       ├── budgets/
│       ├── reports/
│       ├── savings_goals/
│       ├── recurring/
│       ├── notifications/
│       └── profile/
├── test/
└── pubspec.yaml
```

Each feature should contain:

-   `data`: models, data sources, repository implementations.
-   `domain`: entities, repository contracts, use cases.
-   `presentation`: screens, widgets, providers/state.

### Recommended packages

  Package                  Purpose
  ------------------------ ------------------------------
  flutter_riverpod         State management
  dio                      HTTP
  go_router                Navigation
  fl_chart                 Charts
  flutter_secure_storage   Secure token storage
  drift                    Local SQLite
  firebase_messaging       Push notifications
  image_picker             Receipt selection
  local_auth               Biometric authentication
  intl                     Date and currency formatting
  freezed                  Immutable models
  connectivity_plus        Connectivity awareness

Connectivity detection should not be treated as proof that the API is
reachable. The sync engine must handle request failures and retries.

------------------------------------------------------------------------

## 11. Backend Solution Structure

``` text
SmartExpenseTracker/
├── src/
│   ├── SmartExpenseTracker.API/
│   │   ├── Controllers/
│   │   ├── Middleware/
│   │   ├── Extensions/
│   │   └── Program.cs
│   ├── SmartExpenseTracker.Application/
│   │   ├── Common/
│   │   ├── Interfaces/
│   │   ├── Features/
│   │   │   ├── Authentication/
│   │   │   ├── Accounts/
│   │   │   ├── Categories/
│   │   │   ├── Transactions/
│   │   │   ├── Budgets/
│   │   │   ├── Reports/
│   │   │   └── SavingsGoals/
│   │   └── Validators/
│   ├── SmartExpenseTracker.Domain/
│   │   ├── Entities/
│   │   ├── Enums/
│   │   ├── ValueObjects/
│   │   ├── Events/
│   │   └── Exceptions/
│   ├── SmartExpenseTracker.Infrastructure/
│   │   ├── Persistence/
│   │   ├── Repositories/
│   │   ├── Identity/
│   │   ├── Services/
│   │   ├── Notifications/
│   │   └── BackgroundJobs/
│   └── SmartExpenseTracker.Shared/
├── tests/
│   ├── UnitTests/
│   ├── IntegrationTests/
│   └── ArchitectureTests/
├── deployment/
├── docker-compose.yml
└── SmartExpenseTracker.sln
```

Keep dependencies pointing inward: Domain should not depend on
Application, Infrastructure, or API. Avoid adding abstractions that do
not solve a real requirement.

------------------------------------------------------------------------

## 12. Offline-First Synchronization

### 12.1 Proposed flow

``` mermaid
flowchart TD
    A[User creates transaction] --> B[Save to local SQLite]
    B --> C[Add operation to sync queue]
    C --> D{API reachable?}
    D -->|No| E[Keep pending]
    E --> D
    D -->|Yes| F[Send operation with idempotency key]
    F --> G{Server accepts?}
    G -->|Yes| H[Save server ID and mark synced]
    G -->|No| I[Retry or mark conflict]
    I --> J[Resolve according to operation policy]
    J --> D
    H --> K[Refresh local dashboard]
```

### 12.2 Sync metadata

-   LocalId
-   ServerId
-   SyncStatus
-   ClientOperationId
-   CreatedAt
-   UpdatedAt
-   LastSyncAttemptAt
-   RetryCount

### 12.3 Synchronization rules

-   Generate a stable operation ID on the device.
-   Send an idempotency key with every financial write.
-   Server stores the result associated with that key.
-   Repeated requests return the original result rather than posting
    again.
-   Use bounded exponential backoff.
-   Do not silently overwrite posted financial records.
-   Provide a user-visible resolution flow for conflicts.
-   Reconcile local balances with server ledger data after
    synchronization.

------------------------------------------------------------------------

## 13. AI Financial Assistant (Post-MVP)

### Features

-   "How much did I spend this month?"
-   "Which category has the highest expenses?"
-   "Compare my spending with last month."
-   "Show my largest transactions."
-   "Suggest ways to reduce my spending."
-   "Summarize my monthly cash flow."

### Architecture

1.  Authenticate the user.
2.  Retrieve only that user's authorized financial data.
3.  Calculate trusted metrics in backend services.
4.  Send the minimum necessary aggregated context to the AI provider.
5.  Validate and structure the AI response.
6.  Display explanations with relevant reporting periods and data
    sources.

### AI security rules

-   Never expose database credentials to the model.
-   Do not allow arbitrary model-generated SQL execution.
-   Enforce authorization before preparing AI context.
-   Minimize and redact sensitive data.
-   Explain that recommendations are informational, not professional
    financial advice.
-   Allow users to disable AI processing.

------------------------------------------------------------------------

## 14. Sprint-by-Sprint Implementation Roadmap

Estimate: 12--16 weeks of focused development, depending on scope,
testing, and integrations.

### Phase 1 --- Foundation

#### Sprint 1: Requirements and Project Setup

**Estimate:** 1 week

Tasks: - Finalize BRD and SRS. - Confirm MVP scope and acceptance
criteria. - Design architecture and ERD. - Create GitHub repository and
branch strategy. - Create Flutter project. - Create NestJS TypeScript API. - Configure SQL Server and selected ORM. - Configure
OpenAPI/Swagger. - Add CI build pipelines. - Establish coding standards.

Deliverables: - Architecture baseline. - Initial database migration. -
Running backend skeleton. - Running Flutter skeleton. - Project
documentation.

#### Sprint 2: Authentication and User Management

**Estimate:** 1 week

Backend: - Registration and login. - Secure password hashing. - JWT
access tokens. - Refresh token rotation and revocation. - Password reset
and email verification. - User profile endpoints.

Mobile: - Splash and onboarding. - Login and registration. -
Forgot/reset password. - Secure token storage. - Authentication routing.

Acceptance: - Users can register and sign in. - Expired access tokens
can be refreshed securely. - Logout revokes refresh token. - Protected
endpoints reject unauthenticated requests.

### Phase 2 --- Core MVP

#### Sprint 3: Accounts and Categories

**Estimate:** 1 week

Backend: - Account CRUD. - Category CRUD. - System category seeding. -
Account ownership validation.

Mobile: - Account list and form. - Category list and form. - Account and
category selection.

Acceptance: - A user can manage multiple accounts and categories. - A
user cannot access another user's records.

#### Sprint 4: Transactions and Ledger

**Estimate:** 2 weeks

Backend: - Income and expense creation. - Transfers. - Ledger posting. -
Reversal/void operations. - Search, filters, and pagination. - Receipt
upload metadata and storage. - Idempotency and concurrency protection.

Mobile: - Transaction list. - Add income/expense. - Transfer form. -
Details and edit/void workflow. - Filters and receipt attachment.

Acceptance: - Account balances reconcile with ledger postings. -
Transfer is atomic. - Duplicate requests do not double-post. -
Transaction history is auditable.

#### Sprint 5: Dashboard and Analytics

**Estimate:** 1 week

Backend: - Dashboard summary. - Income/expense totals. - Account
balances. - Category breakdown. - Monthly trend. - Recent transactions.

Mobile: - Summary cards. - Charts. - Period selector. - Recent
activity. - Loading, empty, and error states.

Acceptance: - Dashboard values match source transactions and ledger. -
Transfers are excluded from income/expense totals. - Multi-currency
totals are not incorrectly combined.

#### Sprint 6: Budget Management

**Estimate:** 1 week

Backend: - Budget CRUD. - Category limits. - Spending calculation. -
Threshold rules.

Mobile: - Budget overview. - Create/edit budget. - Category progress. -
Alert settings.

Acceptance: - Budget spending uses the correct period and category. -
Transfers are excluded. - Threshold notifications are not duplicated.

#### Sprint 7: Reports and Savings Goals

**Estimate:** 1--2 weeks

Backend: - Daily/monthly/yearly reports. - Category analysis. - Savings
goals and contributions. - CSV export.

Mobile: - Report screens. - Date filters. - Goal creation and
contribution. - Progress views. - CSV export/share.

Acceptance: - Reports reconcile with ledger and transactions. - Savings
contributions are traceable. - Date boundaries are tested.

#### Sprint 8: MVP Testing and Beta Release

**Estimate:** 1 week

Tasks: - Backend unit and integration tests. - Flutter unit and widget
tests. - Financial calculation tests. - Multi-user authorization
tests. - Device testing on Android and iOS. - Performance and
accessibility review. - Staging deployment. - Beta builds and feedback
collection.

Deliverable: - MVP beta release.

### Phase 3 --- Advanced Features

#### Sprint 9: Recurring Transactions and Notifications

**Estimate:** 1 week

-   Recurring schedules.
-   Background processing.
-   Idempotent occurrence generation.
-   Push notification registration.
-   Budget alerts and reminders.
-   Notification preferences.

#### Sprint 10: Offline Support and Synchronization

**Estimate:** 1--2 weeks

-   Drift/SQLite local storage.
-   Offline transaction capture.
-   Sync queue.
-   Retry and backoff.
-   Idempotent server processing.
-   Conflict handling.
-   Reconciliation.

#### Sprint 11: AI Financial Assistant

**Estimate:** 1--2 weeks

-   AI chat UI.
-   Authorized financial data retrieval.
-   Spending summaries.
-   Trend explanations.
-   Budget recommendations.
-   Privacy controls and usage limits.

### Phase 4 --- Commercial Release

#### Sprint 12: Production Readiness and Commercial Release

**Estimate:** 2 weeks

-   Subscription plans.
-   Billing integration.
-   Admin operations dashboard.
-   Security review.
-   Privacy policy and terms.
-   Backup and recovery testing.
-   Monitoring and alerting.
-   CI/CD production pipeline.
-   Store listing assets and release preparation.
-   Google Play and Apple App Store submission.

------------------------------------------------------------------------

## 15. Testing Strategy

  Test type                  Tools / approach
  -------------------------- ------------------------------------
  Backend unit tests         Jest
  API integration tests      WebApplicationFactory
  Database tests             Dedicated SQL Server test database
  Architecture tests         NetArchTest or equivalent
  Flutter unit tests         flutter_test
  Widget tests               flutter_test
  Mobile integration tests   integration_test
  Load tests                 k6
  Security tests             OWASP ZAP and manual review

### Critical financial test cases

1.  Income increases the correct account balance.
2.  Expense decreases the correct account balance.
3.  Transfer updates both accounts atomically.
4.  Editing a posted transaction creates appropriate
    reversal/replacement entries.
5.  Voiding a transaction reverses its financial effect.
6.  Concurrent requests cannot double-post.
7.  Duplicate idempotency keys cannot create duplicate transactions.
8.  Transfers are excluded from income and expense reports.
9.  Budget calculations use correct dates and categories.
10. Users cannot read or modify another user's records.
11. Offline synchronization does not create duplicates.
12. Currency conversion uses the recorded rate and policy.

------------------------------------------------------------------------

## 16. Security and Privacy

  -----------------------------------------------------------------------
  Area                                Requirement
  ----------------------------------- -----------------------------------
  Authentication                      Secure identity implementation and
                                      JWT

  Refresh tokens                      Hashed, rotated, revocable

  Passwords                           Strong password hashing

  API                                 HTTPS, authorization, rate limiting

  Data isolation                      User ownership enforced server-side

  Mobile storage                      Secure storage for secrets

  Biometrics                          Local unlock; never store biometric
                                      data

  Uploads                             MIME/type/size validation and safe
                                      storage

  Database                            Encryption at rest and tested
                                      backups

  Audit                               Record important security and
                                      financial events

  Logging                             Do not log passwords, tokens, or
                                      sensitive financial payloads

  Privacy                             Data export, retention policy,
                                      account deletion process
  -----------------------------------------------------------------------

Never trust a `UserId` supplied by the client. Derive the user identity
from the validated authentication context and enforce ownership in every
query and command.

------------------------------------------------------------------------

## 17. Commercial Model

Suggested Freemium model:

  Feature                         Free          Premium
  ------------------------------- ------------- --------------------
  Basic income/expense tracking   Yes           Yes
  Basic dashboard                 Yes           Yes
  Accounts                        Limited       Expanded/unlimited
  Budgets                         Limited       Expanded/unlimited
  Basic reports                   Yes           Yes
  Advanced reports                No            Yes
  Export                          Limited       Expanded
  AI assistant                    No or trial   Yes
  Family sharing                  No            Optional
  Ad-free experience              Optional      Yes

Potential revenue: - Monthly subscription. - Annual subscription. -
Family plan. - Optional lifetime plan.

Do not lock users out of their existing financial records when a
subscription expires. Clearly communicate plan limits and data export
options.

Payment integration must comply with the relevant Google Play and Apple
App Store billing policies for digital subscriptions.

------------------------------------------------------------------------

## 18. Deployment Architecture

``` mermaid
flowchart TD
    A[Flutter Android / iOS] --> B[HTTPS]
    J[Admin Web Dashboard] --> B
    B --> C[NestJS API]
    C --> D[(SQL Server)]
    C --> E[Redis - Optional]
    C --> F[Object Storage]
    C --> G[Firebase Cloud Messaging]
    C --> H[Background Worker]
    H --> D
    C --> I[AI Provider - Optional]
    C --> K[Monitoring and Logging]
```

### Environments

-   Development
-   QA / Staging
-   Production

### Deployment components

-   NestJS API on Azure App Service or Docker hosting.
-   Azure SQL Database or managed SQL Server.
-   Object storage for receipt files.
-   Firebase Cloud Messaging for push notifications.
-   GitHub Actions for CI/CD.
-   Centralized logs, health checks, metrics, and alerts.
-   Automated database backups and tested restore procedures.

Keep secrets outside source control. Use separate configuration and
credentials for each environment.

------------------------------------------------------------------------

## 19. Project Repository Structure

``` text
SmartExpenseTracker/
├── docs/
│   ├── BRD.md
│   ├── SRS.md
│   ├── HLD.md
│   ├── ERD.md
│   ├── API-Specification.md
│   └── Sprint-Backlog.md
├── backend/
│   └── SmartExpenseTracker.sln
├── mobile/
│   └── smart_expense_tracker/
├── web-admin/
│   └── smart-expense-admin/
├── database/
│   ├── migrations/
│   ├── seed/
│   └── scripts/
├── deployment/
│   ├── docker/
│   └── ci-cd/
├── tests/
└── README.md
```

------------------------------------------------------------------------

## 20. Estimated Timeline

  Workstream                              Estimated period
  --------------------------------------- ------------------
  Foundation and authentication           Weeks 1--2
  Accounts and transactions               Weeks 3--5
  Dashboard, budgets, reports             Weeks 6--8
  MVP testing and beta                    Weeks 9--10
  Web admin foundation and core modules   Weeks 11--13
  Advanced features and offline support   Weeks 14--15
  AI and commercial readiness             Weeks 16--18

This is an indicative plan for focused development. Store review,
payment-provider approval, production compliance, and external
integrations may extend the schedule.

------------------------------------------------------------------------

## 21. Sprint 1 -- Detailed Starting Tasks

### Epic 1: Project initialization

-   [ ] Create GitHub repository.
-   [ ] Add README and contribution guidelines.
-   [ ] Define `main`, `develop`, and feature branch strategy.
-   [ ] Configure `.gitignore` for Flutter, Node.js, IDEs, and secrets.
-   [ ] Configure pull request checks.

### Epic 2: Backend foundation

-   [ ] Install/configure Node.js LTS and Nest CLI.
-   [ ] Create solution and project layers.
-   [ ] Configure project references and dependency direction.
-   [ ] Configure SQL Server ORM adapter and migrations.
-   [ ] Add initial DbContext.
-   [ ] Configure connection strings through environment-specific
    configuration.
-   [ ] Add Swagger/OpenAPI.
-   [ ] Add global exception handling.
-   [ ] Add health checks.
-   [ ] Add structured logging.
-   [ ] Create and apply initial migration.

### Epic 3: Mobile foundation

-   [ ] Install Flutter SDK and configure Android/iOS toolchains.
-   [ ] Create Flutter project.
-   [ ] Add Riverpod.
-   [ ] Add Dio and API client configuration.
-   [ ] Add go_router.
-   [ ] Configure theme and typography.
-   [ ] Create shared loading, error, and empty-state widgets.
-   [ ] Add environment-based API configuration.
-   [ ] Create initial navigation shell.

### Epic 4: Database baseline

-   [ ] Finalize Users/Identity approach.
-   [ ] Create Accounts entity.
-   [ ] Create Categories entity.
-   [ ] Create Transactions entity.
-   [ ] Create LedgerEntries entity.
-   [ ] Add foreign keys and indexes.
-   [ ] Add audit and concurrency fields.
-   [ ] Prepare default category seed data.
-   [ ] Review financial precision and currency rules.

### Epic 5: Quality baseline

-   [ ] Add backend unit test project.
-   [ ] Add API integration test project.
-   [ ] Add Flutter test structure.
-   [ ] Configure formatting and static analysis.
-   [ ] Configure CI build for backend.
-   [ ] Configure Flutter analyze and test pipeline.
-   [ ] Document local setup instructions.

### Sprint 1 acceptance criteria

-   Backend builds successfully.
-   Flutter application runs on an Android emulator/device.
-   iOS project is configured and builds on macOS with Xcode.
-   API health endpoint responds successfully.
-   Swagger is accessible in development.
-   Database migration applies successfully.
-   CI checks pass.
-   No secrets are committed to Git.

------------------------------------------------------------------------

## 22. Key Product Decisions to Confirm

Before implementation, confirm these decisions:

1.  **Default currency:** BDT, with multi-currency support designed into
    the model.
2.  **Authentication:** Email/password first; phone OTP can be added
    based on product demand.
3.  **Account balance:** Derived/reconciled from ledger entries rather
    than relying only on a manually updated balance field.
4.  **Transaction correction:** Reversal and replacement for posted
    financial entries.
5.  **Offline mode:** MVP can start online-first, but local data and
    sync contracts should be designed with offline support in mind.
6.  **AI:** Post-MVP, using authorized aggregated data rather than
    unrestricted database access.
7.  **Commercial billing:** Add after validating the core product and
    confirming store billing requirements.

------------------------------------------------------------------------

## 23. Recommended Implementation Order

Build the application in this order:

1.  Authentication and user management.
2.  Accounts and categories.
3.  Transactions and financial ledger.
4.  Dashboard and analytics.
5.  Budget management.
6.  Reports and savings goals.
7.  Testing and MVP release.
8.  Recurring transactions and notifications.
9.  Offline synchronization.
10. AI financial assistant.
11. Subscription and commercial release.

**Final recommendation:** Prioritize correctness, security, and
usability of financial transactions before adding advanced features. A
reliable ledger, accurate reports, and strict user-data isolation will
make this a much stronger Senior Software Engineer portfolio project and
a credible commercial product foundation.


------------------------------------------------------------------------

## 24. Responsive Web Admin Panel

### 24.1 Purpose and product boundary

Build a separate, responsive web application for platform operations. It
will use the same NestJS API and SQL Server database as the Flutter apps,
but it must have its own admin routes, permissions, navigation, and
security policies. The admin panel is an operations console; it is not a
second personal-finance app and must not expose users' private financial
records by default.

**Recommended stack**

| Layer | Technology |
|---|---|
| Web framework | Vue 3 + TypeScript + Vite |
| UI | Vuetify 3 or a consistent Tailwind-based component system |
| State management | Pinia |
| Routing | Vue Router with route guards |
| API client | Axios with centralized interceptors |
| Forms and validation | VeeValidate + Zod (or equivalent) |
| Charts | Apache ECharts or Chart.js |
| Authentication | NestJS admin auth endpoints; short-lived access token and rotating refresh token |
| API | Existing Node.js + NestJS API |
| Database | Existing SQL Server; no direct browser-to-database connection |

Use the same visual identity as the mobile app: violet/purple primary
color, light lavender page background, white cards, dark navy text, and
clear green/red financial indicators. Use a desktop-first layout that
also works on tablets and smaller screens.

### 24.2 Admin user roles and permissions

Implement RBAC on the server. Hiding a menu item in Vue is not an access
control mechanism; every protected endpoint must verify permissions.

| Role | Intended access |
|---|---|
| Super Admin | Manage admin accounts, roles, system configuration, and all operational modules |
| Operations Admin | Manage user account status, review support cases, and maintain platform settings within assigned permissions |
| Support Agent | Search users by approved identifiers and view limited account/profile status; no unrestricted access to transaction descriptions or amounts |
| Finance / Subscription Admin | Manage subscription plans, subscription status, billing events, and payment reconciliation metadata |
| Analyst (Read-only) | View aggregated and de-identified platform metrics and export approved reports |

Use least privilege, permission scopes, optional approval for sensitive
operations, and periodic access reviews. Do not provide an unrestricted
“login as user” or impersonation feature. If support access to a user's
financial data is ever required, make it time-limited, purpose-bound,
explicitly authorized, and fully audited.

### 24.3 Admin navigation and screens

1. **Dashboard**
   - Total registered users, active users, new registrations, and suspended accounts.
   - Transaction volume and aggregate income/expense trends, with privacy-safe aggregation.
   - Subscription distribution, conversion, churn, and system health indicators.
   - Date-range filters and drill-down only to permitted aggregate reports.
2. **User Management**
   - Search, filter, paginate, and view user profile/account status.
   - Activate, suspend, or restore accounts with reason and confirmation.
   - View registration date, verification status, subscription tier, and last login where policy permits.
   - Do not show full personal transaction history in the standard user profile.
3. **Subscription & Plans**
   - Create and update Free/Premium/Family plan definitions, feature limits, and pricing metadata.
   - View subscription lifecycle, renewal/cancellation state, and billing provider references.
   - Keep payment card data out of this system; rely on the payment provider for sensitive payment details.
4. **Category Management**
   - Manage system-provided income and expense categories, icons, ordering, and active status.
   - Preserve user-created categories; do not silently overwrite user data when defaults change.
5. **Reports & Analytics**
   - Aggregated user growth, active usage, transaction counts, feature adoption, and subscription reports.
   - Export only authorized aggregate data; apply minimum cohort thresholds where needed to reduce re-identification risk.
6. **Support & Feedback**
   - Track support requests, feedback, issue status, and internal notes.
   - Restrict sensitive attachments and apply retention rules.
7. **Admin Users & Roles**
   - Invite/deactivate admins, assign roles/permissions, and require MFA for privileged accounts.
   - Prevent an admin from granting permissions beyond their own authority.
8. **Audit Logs**
   - Search admin sign-ins, user-status changes, role changes, exports, configuration changes, and sensitive record access.
   - Record actor, action, target, timestamp, reason, correlation ID, and outcome.
   - Make audit events append-only for normal application roles.
9. **System Settings & Health**
   - Manage approved feature flags, notification templates, and operational settings.
   - View API/worker health, queue status, error rates, and deployment version without exposing secrets.

### 24.4 Admin API design

Use a versioned `/api/v1/admin` route namespace and dedicated permission
checks. Example endpoint groups:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/dashboard/summary` | Aggregated dashboard KPIs |
| GET | `/admin/dashboard/activity` | Aggregated activity time series |
| GET | `/admin/users` | Filtered and paginated user directory |
| GET | `/admin/users/{id}` | Privacy-limited user profile |
| PATCH | `/admin/users/{id}/status` | Suspend/restore with reason |
| GET/POST/PATCH | `/admin/plans` | Manage subscription plans |
| GET | `/admin/subscriptions` | Search subscription metadata |
| GET/POST/PATCH | `/admin/categories` | Manage system categories |
| GET | `/admin/reports/{reportKey}` | Authorized aggregate report |
| GET/POST/PATCH | `/admin/support-tickets` | Manage support cases |
| GET/POST/PATCH | `/admin/admin-users` | Manage admin identities |
| GET/POST/PATCH | `/admin/roles` | Manage roles and permissions |
| GET | `/admin/audit-logs` | Search append-only audit events |
| GET/PATCH | `/admin/settings` | Read/update allow-listed settings |
| GET | `/admin/health` | Operational health summary |

All list endpoints must support server-side pagination, sorting, and
allow-listed filters. Validate every input, enforce tenant/user privacy
boundaries, rate-limit sensitive actions, and return a consistent API
response envelope. Never accept `UserId` from the browser as proof of
ownership or authorization.

### 24.5 Web admin project structure

```text
web-admin/
└── smart-expense-admin/
    ├── public/
    ├── src/
    │   ├── app/
    │   │   ├── router/
    │   │   ├── layouts/
    │   │   └── providers/
    │   ├── assets/
    │   ├── components/
    │   ├── composables/
    │   ├── modules/
    │   │   ├── auth/
    │   │   ├── dashboard/
    │   │   ├── users/
    │   │   ├── subscriptions/
    │   │   ├── categories/
    │   │   ├── reports/
    │   │   ├── support/
    │   │   ├── admins-roles/
    │   │   ├── audit-logs/
    │   │   └── system-settings/
    │   ├── services/
    │   │   ├── api-client.ts
    │   │   └── auth.service.ts
    │   ├── stores/
    │   ├── types/
    │   ├── utils/
    │   ├── App.vue
    │   └── main.ts
    ├── tests/
    ├── .env.example
    ├── package.json
    └── vite.config.ts
```

### 24.6 Admin security requirements

- Separate admin authentication policy from consumer sign-in; require MFA for Super Admin and other privileged roles.
- Use short-lived access tokens, rotating/revocable refresh tokens, secure cookie settings where the deployment architecture supports them, and CSRF protection when cookie authentication is used.
- Enforce RBAC/permission checks in NestJS guards and service methods, not only in the frontend.
- Apply rate limits, login throttling, account lockout protections, secure headers, strict CORS allow-lists, and session revocation.
- Require confirmation and a reason for suspension, role changes, exports, and sensitive configuration updates.
- Audit all privileged actions and sensitive data access; never log passwords, tokens, secrets, or full financial payloads.
- Use least-privilege database credentials; the web browser must never connect directly to SQL Server.
- Keep admin access to financial data disabled by default. Prefer aggregated and de-identified reporting.
- Add automated authorization tests to prove that Support Agent and Analyst roles cannot invoke privileged endpoints.

### 24.7 Admin implementation milestones

Treat the admin panel as a dedicated web workstream built against stable API contracts:

- **Admin Sprint A — Foundation:** Vue 3/Vite setup, design system, responsive shell, login, MFA flow, route guards, API client, error handling.
- **Admin Sprint B — Operations:** dashboard KPIs, user directory, user profile/status workflow, categories, server-side filters and pagination.
- **Admin Sprint C — Business operations:** plans, subscriptions, support/feedback, aggregate reports and exports.
- **Admin Sprint D — Governance and release:** admin roles/permissions, audit logs, system health, security tests, accessibility, responsive QA, CI/CD and deployment.

Each milestone requires API contract tests and permission tests. Build screens using realistic seeded demo data, but never put real user financial data into portfolio screenshots or public demo accounts.

### 24.8 Admin acceptance criteria

- Admin web app is deployed separately from the public mobile app and calls only the authenticated NestJS API over HTTPS.
- Every admin screen and endpoint is permission-protected and covered by positive and negative authorization tests.
- Dashboard figures reconcile with documented aggregate definitions and selected date ranges.
- User status changes, role changes, exports, and sensitive actions require appropriate confirmation and create audit events.
- Support and Analyst roles cannot access private transaction details or privileged settings.
- Admin panel is responsive, keyboard accessible, and visually consistent with the purple/violet mobile app.
- No secrets or production personal data are committed to the repository or included in demo fixtures.

### 24.9 Updated delivery recommendation

Deliver the admin panel after the authentication, user, transaction,
subscription, and reporting API contracts are stable. A focused portfolio
release should include the Dashboard, User Management, Categories,
Subscriptions, Reports, Admin Roles, and Audit Logs. Keep support tooling
and advanced system operations as later increments if the schedule is
limited. Add approximately 2–3 weeks to the original 12–16 week estimate,
depending on the number of admin modules and the depth of security
validation.
