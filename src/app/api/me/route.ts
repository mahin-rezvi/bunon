import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { isLocale } from "@/i18n/config";
import { getCurrentUser, refreshSessionIfNeeded } from "@/server/auth/session";
import { getCart } from "@/server/cart/service";

export const dynamic = "force-dynamic";

/**
 * Per-visitor state (cart, wishlist, signed-in user) loaded once after page paint.
 * Keeping it out of page rendering lets catalog pages stay static and CDN-cacheable.
 */
export async function GET(request: NextRequest) {
  const localeParam = request.nextUrl.searchParams.get("locale");
  const locale = isLocale(localeParam) ? localeParam : "en";
  await refreshSessionIfNeeded();
  const user = await getCurrentUser();
  const [cart, wishlist] = await Promise.all([
    getCart(locale),
    user ? db.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } }) : Promise.resolve([]),
  ]);
  return NextResponse.json(
    {
      user: user ? { name: user.name, email: user.email, role: user.role } : null,
      cart,
      wishlist: wishlist.map((w) => w.productId),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
