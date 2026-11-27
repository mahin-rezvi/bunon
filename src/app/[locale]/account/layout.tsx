import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/server/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { t } from "@/i18n/format";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account`);
  const dict = getDictionary(locale);
  const a = dict.account;
  const links = [
    { href: `/${locale}/account`, label: a.orders },
    { href: `/${locale}/account/addresses`, label: a.addresses },
    { href: `/${locale}/account/wishlist`, label: a.wishlist },
    { href: `/${locale}/account/settings`, label: a.settings },
  ];
  return (
    <div className="container-x py-10 lg:py-14">
      <p className="eyebrow">{a.title}</p>
      <h1 className="mt-2 font-display text-title">{t(a.hello, { name: user.name.split(" ")[0]! })}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_1fr]">
        <nav aria-label={a.title} className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block min-h-11 whitespace-nowrap rounded-full border border-line px-4 py-2.5 text-sm hover:border-burgundy lg:rounded-none lg:border-0 lg:border-l-2 lg:border-transparent lg:hover:border-burgundy">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <form action={logoutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button className="min-h-11 whitespace-nowrap px-4 py-2.5 text-sm text-ink-soft underline-offset-4 hover:underline">{dict.auth.signOut}</button>
              </form>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
