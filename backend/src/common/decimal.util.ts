/**
 * Exact decimal helpers for DECIMAL(19,4) money values. Money is never handled as a JS float:
 * values travel as strings and arithmetic is done on scaled BigInts (4 decimal places).
 */
const SCALE = 4;
const DECIMAL_RE = /^-?\d+(\.\d{1,4})?$/;

/** Max 15 integer digits + 4 decimals = 19 digits, i.e. what DECIMAL(19,4) can hold. */
export const MONEY_INPUT_PATTERN = /^-?\d{1,15}(\.\d{1,4})?$/;

export function toScaled(value: string): bigint {
  if (!DECIMAL_RE.test(value)) throw new Error(`Invalid decimal value: "${value}"`);
  const negative = value.startsWith('-');
  const [whole, fraction = ''] = (negative ? value.slice(1) : value).split('.');
  const scaled = BigInt(whole + fraction.padEnd(SCALE, '0'));
  return negative ? -scaled : scaled;
}

export function fromScaled(scaled: bigint): string {
  const negative = scaled < 0n;
  const digits = (negative ? -scaled : scaled).toString().padStart(SCALE + 1, '0');
  const text = `${digits.slice(0, -SCALE)}.${digits.slice(-SCALE)}`;
  return negative ? `-${text}` : text;
}

/** Normalises any valid decimal string to exactly 4 decimal places ("12.5" -> "12.5000"). */
export function normalizeDecimal(value: string): string {
  return fromScaled(toScaled(value));
}

/** OpeningBalance + Σ(Credit) − Σ(Debit), per ADR-002. */
export function computeBalance(opening: string, credits: string, debits: string): string {
  return fromScaled(toScaled(opening) + toScaled(credits) - toScaled(debits));
}

export function isNegative(value: string): boolean {
  return toScaled(value) < 0n;
}
