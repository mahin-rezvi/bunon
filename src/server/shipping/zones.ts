import type { ZoneRule } from "@/server/pricing/totals";

export type ZoneRecord = ZoneRule & {
  nameEn: string;
  nameBn: string;
  districts: string[];
  isDefault: boolean;
  isActive: boolean;
};

/** Match a district to its delivery zone; falls back to the default zone. */
export function resolveZone<T extends ZoneRecord>(zones: T[], district: string | null | undefined): T | null {
  const active = zones.filter((z) => z.isActive);
  if (district) {
    const match = active.find((z) => z.districts.includes(district));
    if (match) return match;
  }
  return active.find((z) => z.isDefault) ?? null;
}
