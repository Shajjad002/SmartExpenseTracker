# ADR-001: Persistence — TypeORM (not Prisma) behind repository ports

**Status:** accepted · **Date:** 2026-11-26

The plan asks to validate Prisma's SQL Server support and fall back to TypeORM if unsuitable.

**Decision:** TypeORM 0.3 with the `mssql` driver.
- Mature SQL Server support (`DATETIME2`, `DECIMAL(19,4)`, `BIGINT IDENTITY`, transactions, `QueryRunner` for raw DDL such as filtered unique indexes and the ledger immutability trigger — both used in the initial migration).
- No native query-engine binary to download in CI/Docker.
- The application layer depends on **repository interfaces** (`IUserRepository`, `IRefreshTokenRepository`, `IUserTokenRepository`); TypeORM lives in `typeorm-*.repository.ts` adapters bound in `PersistenceModule`. Integration tests substitute in-memory adapters, and a later switch to Prisma would touch only the adapters.

**Trade-offs / notes**
- Migrations are hand-written SQL (explicit, reviewable), `synchronize` is off. Entities and migrations must be kept in sync by hand; add a CI schema-drift check later.
- No ORM relations are declared; foreign keys are enforced in the database. Relations can be added per module when a use case needs joins.
- Optimistic concurrency uses an `INT RowVersion` incremented by TypeORM's `@VersionColumn` (the plan's `ROWVERSION` type is not natively supported as a version column). Revisit in Sprint 4 if byte-level `ROWVERSION` is preferred.
- BIGINT ids are strings in TypeScript to avoid precision loss; monetary `DECIMAL` values are strings too.
- Stack pinned to the NestJS 11 (CommonJS) line; NestJS 12 is ESM-only and would require `.js` import suffixes throughout.
