const bool = (v: string | undefined, d: boolean) =>
  v === undefined ? d : v.toLowerCase() === 'true';
const int = (v: string | undefined, d: number) =>
  v === undefined || v === '' ? d : parseInt(v, 10);

const configuration = () => {
  const dbType = (
    (process.env.DB_TYPE ?? 'mssql').toLowerCase() === 'mongodb' ? 'mongodb' : 'mssql'
  ) as 'mssql' | 'mongodb';

  return {
    env: process.env.NODE_ENV ?? 'development',
    port: int(process.env.PORT, 3000),
    appBaseUrl: process.env.APP_BASE_URL ?? 'http://localhost:3000',
    authLinkBaseUrl:
      process.env.AUTH_LINK_BASE_URL ?? process.env.APP_BASE_URL ?? 'http://localhost:3000',
    appLinks: {
      androidCertSha256: (process.env.ANDROID_CERT_SHA256 ?? '')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
      appleTeamId: (process.env.APPLE_TEAM_ID ?? '').trim(),
    },
    mail: {
      provider: process.env.MAIL_PROVIDER ?? '',
      from: process.env.MAIL_FROM ?? '',
      sendGridApiKey: process.env.SENDGRID_API_KEY ?? '',
    },
    attachmentStorageDir: process.env.ATTACHMENT_STORAGE_DIR ?? 'data/private-attachments',
    corsOrigins: (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    adminEmails: (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
    dbType,
    mongodb: {
      uri: process.env.MONGODB_URI ?? '',
      dbName: process.env.MONGODB_DB_NAME || process.env.DB_NAME || 'SmartExpenseTrackerDB',
    },
    db: {
      host: process.env.DB_HOST ?? 'localhost',
      port: int(process.env.DB_PORT, 1433),
      username: process.env.DB_USER ?? 'sa',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME ?? 'SmartExpenseTrackerDB',
      encrypt: bool(process.env.DB_ENCRYPT, false),
      trustServerCertificate: bool(process.env.DB_TRUST_SERVER_CERTIFICATE, false),
      migrationsRun: bool(process.env.DB_MIGRATIONS_RUN, false),
    },
    auth: {
      accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
      accessTtlSeconds: int(process.env.JWT_ACCESS_TTL_SECONDS, 900),
      refreshTtlDays: int(process.env.REFRESH_TOKEN_TTL_DAYS, 30),
      bcryptRounds: int(process.env.BCRYPT_ROUNDS, 12),
      maxFailedLogins: int(process.env.MAX_FAILED_LOGINS, 5),
      lockoutMinutes: int(process.env.LOCKOUT_MINUTES, 15),
      emailTokenTtlHours: 24,
      resetTokenTtlMinutes: 60,
      issuer: 'smart-expense-tracker',
    },
  };
};

export type AppConfig = ReturnType<typeof configuration>;
export default configuration;
