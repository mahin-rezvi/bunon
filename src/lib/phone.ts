/**
 * Bangladesh mobile numbers: 11 digits starting 01[3-9], optionally prefixed by +88 / 88.
 * Normalised form is the local 11-digit format, e.g. "01712345678".
 */
const BD_MOBILE = /^01[3-9]\d{8}$/;
const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";

export function normalizeBdPhone(input: string): string | null {
  const ascii = input.replace(/[০-৯]/g, (d) => String(BANGLA_DIGITS.indexOf(d)));
  let digits = ascii.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("880")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("88")) digits = digits.slice(2);
  return BD_MOBILE.test(digits) ? digits : null;
}

export function formatBdPhone(normalized: string): string {
  return `+880 ${normalized.slice(1, 5)}-${normalized.slice(5)}`;
}
