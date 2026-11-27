/** Interpolate "{name}" placeholders. Works on server and client. */
export function t(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function localDigits(value: number | string, locale: string): string {
  const s = String(value);
  return locale === "bn" ? s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]!) : s;
}

export function formatDate(date: Date | string, locale: string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", ...opts }).format(
    new Date(date),
  );
}

export function cmToHaat(cm: number): string {
  return (cm / 45.72).toFixed(1).replace(/\.0$/, "");
}
