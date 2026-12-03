let supported: Set<string> | undefined;

/** True for ISO 4217 codes known to the runtime's ICU data (e.g. BDT, USD, EUR). */
export function isSupportedCurrency(code: string): boolean {
  supported ??= new Set(
    (Intl as unknown as { supportedValuesOf(key: string): string[] }).supportedValuesOf('currency'),
  );
  return supported.has(code);
}
