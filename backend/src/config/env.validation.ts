/** Fail fast at startup when required configuration is missing or unsafe. */
export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const nodeEnv = (env.NODE_ENV as string) ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv))
    errors.push('NODE_ENV must be development|test|production');

  const secret = (env.JWT_ACCESS_SECRET as string) ?? '';
  const dbType = ((env.DB_TYPE as string) ?? 'mssql').toLowerCase();
  if (secret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  if (nodeEnv === 'production' && secret.startsWith('change-me'))
    errors.push('JWT_ACCESS_SECRET must not use the example value in production');

  const mailProvider = ((env.MAIL_PROVIDER as string) ?? '').toLowerCase();
  if (mailProvider && mailProvider !== 'sendgrid')
    errors.push('MAIL_PROVIDER must be sendgrid when set');
  if (mailProvider === 'sendgrid') {
    if (!(env.SENDGRID_API_KEY as string))
      errors.push('SENDGRID_API_KEY is required when MAIL_PROVIDER=sendgrid');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((env.MAIL_FROM as string) ?? ''))
      errors.push('MAIL_FROM must be a valid sender email when MAIL_PROVIDER=sendgrid');
  }
  if (nodeEnv === 'production') {
    if (mailProvider !== 'sendgrid')
      errors.push('MAIL_PROVIDER=sendgrid is required in production');
    if (!/^https:\/\//i.test((env.APP_BASE_URL as string) ?? ''))
      errors.push('APP_BASE_URL must use HTTPS in production');
    const authLinks = (env.AUTH_LINK_BASE_URL as string) ?? '';
    // Any app can claim a custom scheme and capture reset tokens; only a verified HTTPS domain is safe.
    if (!/^https:\/\/[a-z0-9.-]+$/i.test(authLinks))
      errors.push(
        'AUTH_LINK_BASE_URL must be an HTTPS app-link origin (no path or trailing slash) in production',
      );
    if (String(env.DB_TRUST_SERVER_CERTIFICATE ?? '').toLowerCase() === 'true')
      errors.push('DB_TRUST_SERVER_CERTIFICATE must be false in production');
    if (dbType === 'mssql' && String(env.DB_ENCRYPT ?? '').toLowerCase() !== 'true')
      errors.push('DB_ENCRYPT must be true in production');
    if (!(env.ATTACHMENT_STORAGE_DIR as string)?.trim())
      errors.push('ATTACHMENT_STORAGE_DIR must point to a persistent private volume in production');
    if (!(env.ADMIN_EMAILS as string)?.trim())
      errors.push(
        'ADMIN_EMAILS must contain at least one verified administrator email in production',
      );
    const origins = ((env.CORS_ORIGINS as string) ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    if (origins.length === 0 || origins.some((origin) => !/^https:\/\//i.test(origin)))
      errors.push('CORS_ORIGINS must contain only HTTPS origins in production');
  }

  if (!['mssql', 'mongodb'].includes(dbType)) errors.push('DB_TYPE must be mssql|mongodb');

  if (nodeEnv !== 'test') {
    if (dbType === 'mongodb') {
      const uri = (env.MONGODB_URI as string) ?? '';
      if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
        errors.push('MONGODB_URI must be a valid mongodb:// or mongodb+srv:// URI');
      }
    } else if (!env.DB_PASSWORD) {
      errors.push('DB_PASSWORD is required');
    }
  }
  for (const key of [
    'PORT',
    'DB_PORT',
    'JWT_ACCESS_TTL_SECONDS',
    'REFRESH_TOKEN_TTL_DAYS',
    'BCRYPT_ROUNDS',
  ]) {
    if (env[key] !== undefined && env[key] !== '' && !/^\d+$/.test(String(env[key])))
      errors.push(`${key} must be a positive integer`);
  }
  if (errors.length)
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  return env;
}
