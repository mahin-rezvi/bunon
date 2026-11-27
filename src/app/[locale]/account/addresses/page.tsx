import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { db } from "@/lib/db";
import { DIVISIONS } from "@/lib/bd-geo";
import { requireUser } from "@/server/auth/session";
import { deleteAddressAction, setDefaultAddressAction } from "@/features/account/actions";
import { AddressForm } from "@/components/account/AddressForm";

export default async function AddressesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account/addresses`);
  const dict = getDictionary(locale);
  const a = dict.account;
  const { errors: _checkoutErrors, ...checkoutStrings } = dict.checkout;
  void _checkoutErrors;
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });

  return (
    <section aria-labelledby="addr-title" className="space-y-8">
      <h2 id="addr-title" className="font-display text-2xl">{a.addresses}</h2>
      {addresses.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((ad) => (
            <li key={ad.id} className="card-surface p-5 text-sm">
              <p className="font-medium">
                {ad.label} {ad.isDefault ? <span className="ml-2 rounded-full bg-sage/30 px-2 py-0.5 text-xs">{a.default}</span> : null}
              </p>
              <address className="mt-2 not-italic text-ink-soft">
                {ad.fullName} · {ad.phone}<br />
                {ad.line1}{ad.line2 ? `, ${ad.line2}` : ""}<br />
                {ad.upazila}, {ad.district}, {ad.division} {ad.postcode ?? ""}
              </address>
              <div className="mt-3 flex gap-4">
                {!ad.isDefault ? (
                  <form action={setDefaultAddressAction}>
                    <input type="hidden" name="id" value={ad.id} />
                    <button className="min-h-11 underline underline-offset-4">{a.makeDefault}</button>
                  </form>
                ) : null}
                <form action={deleteAddressAction}>
                  <input type="hidden" name="id" value={ad.id} />
                  <button className="min-h-11 text-danger underline underline-offset-4">{dict.common.remove}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-soft">{a.noAddresses}</p>
      )}
      <AddressForm locale={locale} divisions={DIVISIONS} s={{ ...checkoutStrings, ...a, save: dict.common.save }} v={dict.validation} />
    </section>
  );
}
