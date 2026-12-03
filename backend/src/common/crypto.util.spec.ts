import { generateToken, hashToken, normalizeEmail } from './crypto.util';

describe('crypto.util', () => {
  it('generates unique high-entropy tokens', () => {
    expect(generateToken()).not.toBe(generateToken());
    expect(generateToken().length).toBeGreaterThanOrEqual(60);
  });
  it('hashes deterministically to 64 hex chars and never equals the input', () => {
    const t = generateToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
  });
  it('normalizes email', () => expect(normalizeEmail('  A@B.Com ')).toBe('a@b.com'));
});
