"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { IconHeart } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

export function WishlistButton({
  productId,
  productName,
  labels,
  className,
}: {
  productId: string;
  productName: string;
  labels: { add: string; remove: string };
  className?: string;
}) {
  const { wishlist, toggleWishlist, locale } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const active = wishlist.has(productId);

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${active ? labels.remove : labels.add}: ${productName}`}
      disabled={busy}
      onClick={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await toggleWishlist(productId);
        setBusy(false);
        if (res === "auth") router.push(`/${locale}/login?next=${encodeURIComponent(window.location.pathname)}`);
      }}
      className={cn("grid size-11 place-items-center rounded-full transition-colors", active ? "text-burgundy" : "text-ink", className)}
    >
      <IconHeart filled={active} className="size-5" />
    </button>
  );
}
