import { isSupportedCurrency } from './currency.util';

describe('isSupportedCurrency', () => {
  it.each(['BDT', 'USD', 'EUR'])('accepts %s', (code) =>
    expect(isSupportedCurrency(code)).toBe(true),
  );
  it.each(['ZZZ', 'bdt', 'US', ''])('rejects "%s"', (code) =>
    expect(isSupportedCurrency(code)).toBe(false),
  );
});
