/** Fail fast at startup when required configuration is missing or unsafe. */
export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const nodeEnv = (env.NODE_ENV as string) ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv))
    errors.push('NODE_ENV must be development|test|production');

  const secret = (env.JWT_ACCESS_SECRET as string) ?? '';
  if (secret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  if (nodeEnv === 'production' && secret.startsWith('change-me'))
    errors.push('JWT_ACCESS_SECRET must not use the example value in production');

  const dbType = ((env.DB_TYPE as string) ?? 'mssql').toLowerCase();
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
