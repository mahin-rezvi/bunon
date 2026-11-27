"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import type { CartDTO } from "@/server/cart/service";
import { addToCartAction, setCartQuantityAction, type CartActionResult } from "@/features/cart/actions";
import { toggleWishlistAction } from "@/features/wishlist/actions";
import { CartDrawer, type CartDrawerStrings } from "@/components/cart/CartDrawer";

type Me = { user: { name: string; email: string; role: string } | null; cart: CartDTO; wishlist: string[] };

type StoreCtx = {
  locale: string;
  ready: boolean;
  user: Me["user"];
  cart: CartDTO;
  wishlist: Set<string>;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (variantId: string, quantity: number, opts?: { openDrawer?: boolean }) => Promise<CartActionResult>;
  setQuantity: (variantId: string, quantity: number) => Promise<CartActionResult>;
  toggleWishlist: (productId: string) => Promise<"added" | "removed" | "auth">;
  pending: boolean;
};

const EMPTY: CartDTO = { lines: [], count: 0, subtotalMinor: 0 };
const Ctx = createContext<StoreCtx | null>(null);

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

export function StoreProvider({
  locale,
  strings,
  children,
}: {
  locale: string;
  strings: CartDrawerStrings;
  children: React.ReactNode;
}) {
  const [me, setMe] = useState<Me>({ user: null, cart: EMPTY, wishlist: [] });
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/me?locale=${locale}`, { cache: "no-store", credentials: "same-origin" });
      if (res.ok) setMe(await res.json());
    } finally {
      setReady(true);
    }
  }, [locale]);

  useEffect(() => {
    void refresh();
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) void refresh(); // restored from bfcache — cart may have changed in another tab
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [refresh]);

  const addToCart = useCallback<StoreCtx["addToCart"]>(
    async (variantId, quantity, opts) => {
      const result = await addToCartAction({ variantId, quantity, locale });
      setMe((m) => ({ ...m, cart: result.cart }));
      if (result.ok && opts?.openDrawer !== false) setCartOpen(true);
      return result;
    },
    [locale],
  );

  const setQuantity = useCallback<StoreCtx["setQuantity"]>(
    async (variantId, quantity) => {
      // Optimistic update so the stepper feels instant on slow networks.
      setMe((m) => {
        const lines = m.cart.lines
          .map((l) => (l.variantId === variantId ? { ...l, quantity, lineTotalMinor: l.unitPriceMinor * quantity } : l))
          .filter((l) => l.quantity > 0);
        const live = lines.filter((l) => l.available);
        return {
          ...m,
          cart: {
            lines,
            count: live.reduce((n, l) => n + l.quantity, 0),
            subtotalMinor: live.reduce((s, l) => s + l.lineTotalMinor, 0),
          },
        };
      });
      const result = await setCartQuantityAction({ variantId, quantity, locale });
      startTransition(() => setMe((m) => ({ ...m, cart: result.cart })));
      return result;
    },
    [locale],
  );

  const toggleWishlist = useCallback<StoreCtx["toggleWishlist"]>(async (productId) => {
    const res = await toggleWishlistAction(productId);
    if (!res.ok) return "auth";
    setMe((m) => ({ ...m, wishlist: res.ids }));
    return res.wishlisted ? "added" : "removed";
  }, []);

  const value = useMemo<StoreCtx>(
    () => ({
      locale,
      ready,
      user: me.user,
      cart: me.cart,
      wishlist: new Set(me.wishlist),
      cartOpen,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
      addToCart,
      setQuantity,
      toggleWishlist,
      pending,
    }),
    [locale, ready, me, cartOpen, addToCart, setQuantity, toggleWishlist, pending],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <CartDrawer strings={strings} />
    </Ctx.Provider>
  );
}
