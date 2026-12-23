import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const good = { NODE_ENV: 'development', DB_PASSWORD: 'x', JWT_ACCESS_SECRET: 'a'.repeat(32) };
  it('accepts a valid environment', () => expect(() => validateEnv(good)).not.toThrow());
  it('rejects a short JWT secret', () =>
    expect(() => validateEnv({ ...good, JWT_ACCESS_SECRET: 'short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    ));
  it('rejects the example secret in production', () =>
    expect(() =>
      validateEnv({
        ...good,
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'change-me'.padEnd(40, 'x'),
      }),
    ).toThrow(/example value/));
  it('requires a DB password outside tests', () =>
    expect(() => validateEnv({ ...good, DB_PASSWORD: '' })).toThrow(/DB_PASSWORD/));
  it('requires MONGODB_URI when DB_TYPE=mongodb', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        DB_TYPE: 'mongodb',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
      }),
    ).toThrow(/MONGODB_URI/);
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        DB_TYPE: 'mongodb',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
      }),
    ).not.toThrow();
  });
  it('rejects unsupported DB_TYPE values', () =>
    expect(() => validateEnv({ ...good, DB_TYPE: 'postgres' })).toThrow(/DB_TYPE/));
  it('only allows a verified HTTPS origin for auth links in production', () => {
    const check = (AUTH_LINK_BASE_URL: string) => () =>
      validateEnv({ ...good, NODE_ENV: 'production', AUTH_LINK_BASE_URL });
    for (const bad of ['smartexpensetracker://auth', 'http://links.test', 'https://links.test/'])
      expect(check(bad)).toThrow(/AUTH_LINK_BASE_URL/);
    // Other production settings are still missing, so it throws, but not about the link.
    expect(check('https://links.test')).not.toThrow(/AUTH_LINK_BASE_URL/);
  });
  it('rejects non-numeric ports', () =>
    expect(() => validateEnv({ ...good, PORT: 'abc' })).toThrow(/PORT/));
});
