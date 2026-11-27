import type { Dictionary } from "@/i18n/dictionaries/types";
import { FABRICS, OCCASIONS, TRANSPARENCY, WEAVES, optionLabel } from "@/lib/catalog-options";
import { cmToHaat, localDigits, t } from "@/i18n/format";

type Spec = {
  sku: string; fabric: string; weave: string; origin: string | null; originVerified: boolean;
  lengthCm: number | null; widthCm: number | null; blousePieceIncluded: boolean; blouseLengthCm: number | null;
  weightGrams: number | null; transparency: string | null; isHandloom: boolean; occasions: string[];
};

/** Saree specifications straight from stored product data — nothing is inferred or invented. */
export function ProductSpecs({ product: p, locale, dict }: { product: Spec; locale: string; dict: Dictionary }) {
  const d = dict.product;
  const n = (v: number | string) => localDigits(v, locale);
  const unit = { cm: locale === "bn" ? "সেমি" : "cm", haat: locale === "bn" ? "হাত" : "haat", g: locale === "bn" ? "গ্রাম" : "g" };
  const len = (cm: number) => `${n(cm)} ${unit.cm} (≈ ${n(cmToHaat(cm))} ${unit.haat})`;
  const rows: Array<[string, string]> = [
    [d.fabric, optionLabel(FABRICS, p.fabric, locale)],
    [d.weave, optionLabel(WEAVES, p.weave, locale) + (p.isHandloom ? ` · ${d.handloom}` : "")],
    ...(p.originVerified && p.origin ? ([[d.origin, p.origin]] as Array<[string, string]>) : []),
    ...(p.lengthCm ? ([[d.length, len(p.lengthCm)]] as Array<[string, string]>) : []),
    ...(p.widthCm ? ([[d.width, `${n(p.widthCm)} ${unit.cm}`]] as Array<[string, string]>) : []),
    [
      d.blousePiece,
      p.blousePieceIncluded
        ? p.blouseLengthCm
          ? t(d.blouseIncluded, { length: len(p.blouseLengthCm) })
          : d.blouseIncludedNoLength
        : d.blouseNotIncluded,
    ],
    ...(p.weightGrams ? ([[d.weight, `${n(p.weightGrams)} ${unit.g}`]] as Array<[string, string]>) : []),
    ...(p.transparency ? ([[d.transparency, optionLabel(TRANSPARENCY, p.transparency, locale)]] as Array<[string, string]>) : []),
    ...(p.occasions.length ? ([[d.occasions, p.occasions.map((o) => optionLabel(OCCASIONS, o, locale)).join(", ")]] as Array<[string, string]>) : []),
    [d.sku, p.sku],
  ];
  return (
    <div>
      <dl className="divide-y divide-line border-y border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3 text-sm">
            <dt className="text-ink-soft">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-soft">{d.measurementHint}</p>
    </div>
  );
}
