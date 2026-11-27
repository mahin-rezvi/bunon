/**
 * Controlled vocabularies for filters. Keys are stored on products; labels are localised.
 * Adding a value here makes it available to admin forms and storefront filters.
 */
export type Option = { key: string; en: string; bn: string };

export const FABRICS: Option[] = [
  { key: "cotton", en: "Cotton", bn: "সুতি" },
  { key: "half-silk", en: "Half silk", bn: "হাফ সিল্ক" },
  { key: "silk", en: "Silk", bn: "সিল্ক" },
  { key: "muslin", en: "Muslin", bn: "মসলিন" },
  { key: "katan-silk", en: "Katan silk", bn: "কাতান সিল্ক" },
  { key: "linen", en: "Linen", bn: "লিনেন" },
];

export const WEAVES: Option[] = [
  { key: "jamdani", en: "Jamdani", bn: "জামদানি" },
  { key: "tangail", en: "Tangail weave", bn: "টাঙ্গাইল বুনন" },
  { key: "katan", en: "Katan", bn: "কাতান" },
  { key: "handloom", en: "Plain handloom", bn: "তাঁত" },
  { key: "block-print", en: "Block print", bn: "ব্লক প্রিন্ট" },
  { key: "hand-embroidery", en: "Hand embroidery", bn: "হাতের কাজ" },
];

export const OCCASIONS: Option[] = [
  { key: "wedding", en: "Wedding", bn: "বিয়ে" },
  { key: "eid", en: "Eid", bn: "ঈদ" },
  { key: "boishakh", en: "Pohela Boishakh", bn: "পহেলা বৈশাখ" },
  { key: "puja", en: "Puja", bn: "পূজা" },
  { key: "formal", en: "Formal events", bn: "আনুষ্ঠানিক" },
  { key: "gift", en: "Gifts", bn: "উপহার" },
  { key: "everyday", en: "Everyday wear", bn: "প্রতিদিন" },
];

export const COLOR_FAMILIES: Array<Option & { hex: string }> = [
  { key: "red", en: "Red", bn: "লাল", hex: "#A3202B" },
  { key: "maroon", en: "Maroon", bn: "মেরুন", hex: "#5B1A2B" },
  { key: "pink", en: "Pink", bn: "গোলাপি", hex: "#D77A93" },
  { key: "orange", en: "Orange", bn: "কমলা", hex: "#D9782D" },
  { key: "yellow", en: "Yellow", bn: "হলুদ", hex: "#E0B43A" },
  { key: "green", en: "Green", bn: "সবুজ", hex: "#4F6F3A" },
  { key: "blue", en: "Blue", bn: "নীল", hex: "#2D4F7C" },
  { key: "purple", en: "Purple", bn: "বেগুনি", hex: "#5E3A6E" },
  { key: "white", en: "White & ivory", bn: "সাদা ও অফ-হোয়াইট", hex: "#F2EDE3" },
  { key: "black", en: "Black", bn: "কালো", hex: "#1F1B1A" },
  { key: "gold", en: "Gold", bn: "সোনালি", hex: "#C49B65" },
];

export const TRANSPARENCY: Option[] = [
  { key: "opaque", en: "Opaque", bn: "অস্বচ্ছ" },
  { key: "semi-sheer", en: "Semi-sheer", bn: "আধা-স্বচ্ছ" },
  { key: "sheer", en: "Sheer", bn: "স্বচ্ছ" },
];

export const SORTS = ["newest", "popular", "price_asc", "price_desc", "relevance"] as const;
export type SortKey = (typeof SORTS)[number];

export function optionLabel(list: Option[], key: string | null | undefined, locale: string): string {
  if (!key) return "";
  const o = list.find((x) => x.key === key);
  return o ? (locale === "bn" ? o.bn : o.en) : key;
}

export const keysOf = (list: Option[]) => list.map((o) => o.key);
