# ADR-002: Ledger convention

**Status:** accepted · **Date:** 2026-11-26

- Balance of an account = `OpeningBalance + Σ(Credit) − Σ(Debit)` over non-reversed ledger entries for that account. A **Credit increases** and a **Debit decreases** the balance, for every account type (signed cash-movement model; credit-card accounts show a negative balance when money is owed).
- Income → one Credit on the destination account. Expense → one Debit on the source account. Transfer → one Debit (source) + one Credit (destination), posted in one database transaction. Cross-currency transfers store source amount, destination amount, rate and rate timestamp on the transaction.
- `LedgerEntries` are append-only (trigger `TR_LedgerEntries_Immutable` rejects UPDATE/DELETE). Edits and voids post reversal entries (`ReversalOfEntryId`) and, for edits, replacement entries.
- Every entry has an `IdempotencyKey`, unique per user, so retried requests (including offline sync) cannot double-post.
- Reports exclude `Transfer` from income/expense; amounts are never summed across currencies without a documented conversion policy.
