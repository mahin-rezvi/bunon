"use client";

import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { IconCheck, IconPlus } from "@/components/ui/Icons";

/** Shown only when the purchase choice is unambiguous (single in-stock variant). */
export function QuickAddButton({ variantId, label, addedLabel, productName }: { variantId: string; label: string; addedLabel: string; productName: string }) {
  const { addToCart } = useStore();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  return (
    <button
      type="button"
      disabled={state === "busy"}
      aria-label={`${label}: ${productName}`}
      onClick={async () => {
        setState("busy");
        const res = await addToCart(variantId, 1);
        setState(res.ok ? "done" : "idle");
        if (res.ok) setTimeout(() => setState("idle"), 1800);
      }}
      className="flex min-h-11 w-full items-center justify-center gap-1.5 border border-ink/80 bg-paper/95 text-xs font-medium tracking-wide uppercase transition-colors hover:bg-ink hover:text-ivory disabled:opacity-60"
    >
      {state === "done" ? <IconCheck className="size-4" /> : <IconPlus className="size-4" />}
      <span aria-live="polite">{state === "done" ? addedLabel : label}</span>
    </button>
  );
}
