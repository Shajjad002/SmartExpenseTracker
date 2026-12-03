import {
  computeBalance,
  fromScaled,
  isNegative,
  MONEY_INPUT_PATTERN,
  normalizeDecimal,
  toScaled,
} from './decimal.util';

describe('decimal.util', () => {
  it('round-trips values exactly', () => {
    expect(fromScaled(toScaled('0'))).toBe('0.0000');
    expect(fromScaled(toScaled('12.5'))).toBe('12.5000');
    expect(fromScaled(toScaled('-0.0001'))).toBe('-0.0001');
    expect(fromScaled(toScaled('999999999999999.9999'))).toBe('999999999999999.9999');
  });

  it('normalises to 4 decimal places', () => {
    expect(normalizeDecimal('1500')).toBe('1500.0000');
    expect(normalizeDecimal('-0')).toBe('0.0000');
  });

  it('avoids float error: 0.1 + 0.2 is exactly 0.3', () => {
    expect(computeBalance('0.1', '0.2', '0')).toBe('0.3000');
  });

  it('computes opening + credits - debits, including negative balances', () => {
    expect(computeBalance('1000.00', '500.50', '200.25')).toBe('1300.2500');
    expect(computeBalance('0', '0', '50')).toBe('-50.0000');
  });

  it('rejects malformed input', () => {
    expect(() => toScaled('1e3')).toThrow();
    expect(() => toScaled('1.23456')).toThrow();
    expect(() => toScaled('abc')).toThrow();
  });

  it('detects negatives', () => {
    expect(isNegative('-1')).toBe(true);
    expect(isNegative('-0')).toBe(false);
    expect(isNegative('0.0001')).toBe(false);
  });

  it('input pattern fits DECIMAL(19,4)', () => {
    expect(MONEY_INPUT_PATTERN.test('999999999999999.9999')).toBe(true);
    expect(MONEY_INPUT_PATTERN.test('1000000000000000')).toBe(false);
    expect(MONEY_INPUT_PATTERN.test('1.23456')).toBe(false);
    expect(MONEY_INPUT_PATTERN.test('1e5')).toBe(false);
  });
});
