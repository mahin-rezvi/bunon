"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { IconBag, IconHeart, IconUser } from "@/components/ui/Icons";

type Strings = { account: string; signIn: string; wishlist: string; cart: string };

export function HeaderActions({ locale, strings: s }: { locale: string; strings: Strings }) {
  const { user, cart, openCart, wishlist, ready } = useStore();
  return (
    <>
      <Link
        href={user ? `/${locale}/account` : `/${locale}/login`}
        className="btn-ghost hidden min-h-11 px-2.5 sm:inline-flex"
        aria-label={user ? s.account : s.signIn}
      >
        <IconUser />
      </Link>
      <Link href={`/${locale}/account/wishlist`} className="btn-ghost relative hidden min-h-11 px-2.5 sm:inline-flex" aria-label={s.wishlist}>
        <IconHeart filled={wishlist.size > 0} className={wishlist.size ? "size-5 text-burgundy" : "size-5"} />
      </Link>
      <button
        type="button"
        onClick={openCart}
        className="btn-ghost relative -mr-2 min-h-11 px-2.5"
        aria-label={`${s.cart}${ready ? ` (${cart.count})` : ""}`}
        aria-haspopup="dialog"
      >
        <IconBag className="size-6" />
        {cart.count > 0 ? (
          <span className="absolute top-1.5 right-0.5 grid min-w-5 place-items-center rounded-full bg-burgundy px-1 text-[0.7rem] leading-5 font-medium text-ivory tabular-nums">
            {cart.count}
          </span>
        ) : null}
      </button>
    </>
  );
}
