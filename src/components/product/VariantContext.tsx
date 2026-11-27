"use client";

import { createContext, useContext, useState } from "react";

export type VariantOption = {
  id: string;
  colorName: string;
  colorHex: string;
  priceMinor: number;
  compareAtMinor: number | null;
  stock: number;
  lowStockThreshold: number;
  /** index into the gallery image list for this variant's main image */
  imageIndex: number | null;
};

type Ctx = { variants: VariantOption[]; selected: VariantOption; select: (id: string) => void };
const VariantCtx = createContext<Ctx | null>(null);

export function useVariant() {
  const ctx = useContext(VariantCtx);
  if (!ctx) throw new Error("useVariant outside VariantProvider");
  return ctx;
}

export function VariantProvider({ variants, children }: { variants: VariantOption[]; children: React.ReactNode }) {
  const initial = variants.find((v) => v.stock > 0) ?? variants[0]!;
  const [selectedId, setSelectedId] = useState(initial.id);
  const selected = variants.find((v) => v.id === selectedId) ?? initial;
  return <VariantCtx.Provider value={{ variants, selected, select: setSelectedId }}>{children}</VariantCtx.Provider>;
}
