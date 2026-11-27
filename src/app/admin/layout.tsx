import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inter, Cormorant_Garamond, Noto_Sans_Bengali } from "next/font/google";
import "../globals.css";
import { getCurrentUser, isStaff } from "@/server/auth/session";
import { site } from "@/lib/site";
import { logoutAction } from "@/features/auth/actions";

const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], variable: "--font-cormorant", display: "swap" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bengali", display: "swap", preload: false });

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: `%s · Admin · ${site.brand}` }, robots: { index: false, follow: false } };

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/requests", label: "Returns & cancellations" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/settings", label: "Delivery zones" },
];

/** UI gate only — every admin Server Action re-checks the role with requireStaff(). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/en/login?next=/admin");
  if (!isStaff(user)) redirect("/en");

  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${bengali.variable}`}>
      <body className="min-h-dvh bg-paper">
        <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
          <aside className="bg-burgundy-deep text-ivory/85 lg:sticky lg:top-0 lg:h-dvh">
            <div className="flex items-center justify-between px-5 py-5">
              <Link href="/admin" className="font-display text-xl tracking-[0.18em] text-ivory uppercase">{site.brand}</Link>
              <Link href="/en" className="text-xs underline">Store ↗</Link>
            </div>
            <nav aria-label="Admin" className="no-scrollbar overflow-x-auto px-3 pb-3 lg:pb-0">
              <ul className="flex gap-1 lg:flex-col">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="block whitespace-nowrap rounded-sm px-3 py-2 text-sm hover:bg-ivory/10 hover:text-ivory">{n.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="hidden px-5 py-6 text-xs lg:block">
              <p className="text-ivory/60">Signed in as</p>
              <p className="truncate">{user.email} · {user.role}</p>
              <form action={logoutAction} className="mt-2">
                <input type="hidden" name="locale" value="en" />
                <button className="underline">Sign out</button>
              </form>
            </div>
          </aside>
          <main className="min-w-0 p-4 sm:p-8">
            {site.demoMode ? <p className="mb-6 bg-ink px-3 py-2 text-xs text-ivory">Demo data — orders and payments here are test records.</p> : null}
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
