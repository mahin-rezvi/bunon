import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/server/auth/session";
import { updateConsentAction } from "@/features/account/actions";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account/settings`);
  const dict = getDictionary(locale);
  return (
    <section aria-labelledby="settings-title" className="max-w-xl">
      <h2 id="settings-title" className="mb-6 font-display text-2xl">{dict.account.settings}</h2>
      <dl className="mb-8 space-y-2 text-sm">
        <div className="flex gap-4"><dt className="w-24 text-ink-soft">{dict.auth.name}</dt><dd>{user.name}</dd></div>
        <div className="flex gap-4"><dt className="w-24 text-ink-soft">{dict.auth.email}</dt><dd>{user.email}</dd></div>
      </dl>
      <form action={updateConsentAction} className="space-y-4">
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="marketingConsent" defaultChecked={user.marketingConsent} className="mt-1 size-4.5 accent-burgundy" />
          {dict.account.marketingConsent}
        </label>
        <button className="btn-primary">{dict.common.save}</button>
      </form>
    </section>
  );
}
