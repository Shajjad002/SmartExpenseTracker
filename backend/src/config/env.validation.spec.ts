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
  it('rejects non-numeric ports', () =>
    expect(() => validateEnv({ ...good, PORT: 'abc' })).toThrow(/PORT/));
});
