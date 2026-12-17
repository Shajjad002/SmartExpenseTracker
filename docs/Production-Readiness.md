# Production and commercial release readiness

## Implemented in this pass

- Production startup now requires HTTPS `APP_BASE_URL`, HTTPS-only `CORS_ORIGINS`, an allow-listed admin email, SendGrid configuration, SQL Server encryption, and an explicit persistent receipt-storage path.
- Docker Compose persists uploaded receipt files in a private named volume. Receipt metadata and upload limits are documented in the API specification.
- Admin authentication uses the existing password login, grants the `admin` JWT role only to verified emails in `ADMIN_EMAILS`, and protects admin routes with a server-side guard.
- The admin console loads live aggregate counts and paginated user metadata, and can activate/deactivate ordinary users. Transaction histories are not exposed.
- Email verification/password reset links support the configured mobile scheme. Android/iOS URL schemes are present in platform manifests.

## Still required before production

- Supply deployment secrets and provider setup: verified SendGrid sender and API key, SQL Server credentials/certificate, JWT secret, administrator email, app/API/admin domains, and `AUTH_LINK_BASE_URL`.
- Replace the Compose local receipt volume with a durable, access-controlled shared object store before running multiple API replicas; configure backups and retention.
- Choose a hosting target and configure staging/production deployment, secret storage, database backup/restore, migration review, alerts, error monitoring, and operational runbooks.
- Configure final Android application ID, iOS bundle ID, signing keys, store accounts, privacy policy, terms, support contact, and verified HTTPS app links if domain-based links are preferred.
- Run backend/unit/HTTP suites, SQL Server migrations, Flutter analysis/tests, Android/iOS builds, accessibility checks, and a staging acceptance run.
- Commercial subscriptions, payment processing, plan enforcement, and billing webhooks are not implemented. Do not advertise paid tiers until those flows and their legal/accounting requirements are complete.
- Admin audit logs, role management beyond the verified email allow-list, and several admin sections remain sample views.
- MFA and immediate access-token revocation are not implemented. Deactivation revokes refresh sessions, while an already-issued access token can remain valid for up to 15 minutes.

Production can be started only after the required environment values pass validation. Live email delivery and a public deployment also require external provider accounts and infrastructure access.
