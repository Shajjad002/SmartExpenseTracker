# Contributing

## Branching
- `main` — always releasable; protected, merge by PR only (CI must pass).
- `develop` — integration branch for the next release.
- `feature/<sprint>-<short-name>` — branch from `develop`, PR back into `develop`.
- `hotfix/<name>` — branch from `main`, merge into `main` and `develop`.

Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

## Standards
- Backend: TypeScript strict mode, ESLint + Prettier (`npm run lint`, `npm run format`).
- Mobile: `dart format`, `flutter analyze` with zero warnings.
- Money is `DECIMAL(19,4)` in the database and a **string** over the API/in Dart parsing — never `float`.
- Never trust a client-supplied `userId`; derive identity from the validated token.
- Never log passwords, tokens or financial payloads.
- Schema changes only via migrations (`synchronize` is off).

## Branch protection (GitHub → Settings → Branches)
Require PR review, require status checks "Backend CI" and "Mobile CI", block force-pushes on `main` and `develop`.
