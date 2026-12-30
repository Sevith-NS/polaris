/** What setup and Settings offer. `cash` is the paper balance setup suggests. */
export const CURRENCIES = [
  { code: 'INR', name: 'Indian rupee', cash: 1_000_000 },
  { code: 'USD', name: 'US dollar', cash: 100_000 },
  { code: 'EUR', name: 'Euro', cash: 92_000 },
  { code: 'GBP', name: 'British pound', cash: 78_000 },
  { code: 'SGD', name: 'Singapore dollar', cash: 130_000 },
  { code: 'AED', name: 'UAE dirham', cash: 367_000 },
  { code: 'JPY', name: 'Japanese yen', cash: 15_000_000 },
  { code: 'AUD', name: 'Australian dollar', cash: 150_000 },
  { code: 'CAD', name: 'Canadian dollar', cash: 137_000 },
  { code: 'CHF', name: 'Swiss franc', cash: 88_000 },
  { code: 'HKD', name: 'Hong Kong dollar', cash: 780_000 },
] as const;

/** The same as choices for a Select. A saved currency that isn't offered stays a choice, or the box would be empty. */
export function currencyOptions(saved: string): { value: string; label: string }[] {
  const offered = CURRENCIES.map((c) => ({ value: c.code as string, label: `${c.name} (${c.code})` }));
  return offered.some((o) => o.value === saved) ? offered : [...offered, { value: saved, label: saved }];
}

const BY_REGION: Record<string, string> = {
  IN: 'INR', US: 'USD', GB: 'GBP', SG: 'SGD', AE: 'AED', JP: 'JPY', AU: 'AUD', CA: 'CAD', CH: 'CHF', HK: 'HKD',
  DE: 'EUR', FR: 'EUR', NL: 'EUR', ES: 'EUR', IT: 'EUR', IE: 'EUR',
};

// One zone, two names: Edge and Node still report the old one.
const INDIA = ['Asia/Kolkata', 'Asia/Calcutta'];

/**
 * The account currency to start setup with. Most browsers in India are set to
 * US or UK English, so an Indian time zone comes before the language.
 */
export function guessCurrency(timeZone: string | undefined, language: string): string {
  if (timeZone && INDIA.includes(timeZone)) return 'INR';
  try {
    const region = new Intl.Locale(language).maximize().region;
    return (region && BY_REGION[region]) || 'USD';
  } catch {
    return 'USD';
  }
}
