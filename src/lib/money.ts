/**
 * Money helpers. All authoritative amounts are integers in minor units
 * (poisha; 100 poisha = 1 BDT). Floats are never used for money.
 */
export type Minor = number;

export function assertMinor(value: number, label = "amount"): asserts value is Minor {
  if (!Number.isSafeInteger(value)) throw new Error(`${label} must be an integer number of minor units`);
}

/** Parse admin input such as "4,850" or "4850.50" into minor units without float math. */
export function parseTakaInput(input: string): Minor | null {
  const cleaned = input.replace(/[,\s৳]/g, "").replace(/^Tk\.?/i, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  return whole * 100 + fraction;
}

/** Minor units → plain taka string for form inputs, e.g. 485050 → "4850.50". */
export function minorToInput(minor: Minor): string {
  const whole = Math.trunc(minor / 100);
  const fraction = Math.abs(minor % 100);
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}

const formatters = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string, fractionDigits: number) {
  const key = `${locale}:${fractionDigits}`;
  let f = formatters.get(key);
  if (!f) {
    // en-IN / bn-BD both use South Asian (lakh) digit grouping: ৳ 1,25,000
    f = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-IN", {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Display a BDT amount: 485000 → "৳ 4,850" (en) / "৳ ৪,৮৫০" (bn). */
export function formatBDT(minor: Minor, locale: string = "en"): string {
  const hasFraction = minor % 100 !== 0;
  const value = numberFormat(locale, hasFraction ? 2 : 0).format(minor / 100);
  return `৳ ${value}`;
}

/** Plain ASCII variant for PDFs and SMS where the taka glyph may be unavailable. */
export function formatBDTAscii(minor: Minor): string {
  const hasFraction = minor % 100 !== 0;
  return `BDT ${numberFormat("en", hasFraction ? 2 : 0).format(minor / 100)}`;
}

/** Whole-percent discount between compare-at and current price (floored). */
export function discountPercent(compareAt: Minor | null | undefined, price: Minor): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.floor(((compareAt - price) * 100) / compareAt);
}

/** Integer-safe percentage of an amount, floored to the poisha. */
export function percentOf(minor: Minor, percent: number): Minor {
  return Math.floor((minor * percent) / 100);
}
