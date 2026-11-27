import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { minorToInput } from "@/lib/money";
import { Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveZoneAction } from "@/features/admin/content";
import { availableMethods } from "@/server/payments/registry";
import { isTestPayments } from "@/lib/env";

export default async function AdminSettings() {
  const staff = await requireStaffPage();
  const zones = await db.shippingZone.findMany({ orderBy: { sortOrder: "asc" } });
  const methods = availableMethods();
  return (
    <>
      <PageHeader title="Delivery zones" />
      <p className="mb-6 max-w-2xl text-sm text-ink-soft">
        Each district matches the first zone that lists it; districts not listed fall back to the default zone. Fees shown on product pages,
        the delivery policy and checkout all come from here. {staff.role !== "ADMIN" ? "Only admins can edit zones." : ""}
      </p>
      <div className="space-y-6">
        {zones.map((z) => (
          <Card key={z.id} title={`${z.nameEn}${z.isDefault ? " · default" : ""}`}>
            <ActionForm action={saveZoneAction} submitLabel="Save zone" className="grid gap-3 md:grid-cols-5">
              <input type="hidden" name="id" value={z.id} />
              <div><label htmlFor={`${z.id}-fee`} className={labelCls}>Fee (৳)</label><input id={`${z.id}-fee`} name="fee" defaultValue={minorToInput(z.feeMinor)} className={inputCls} /></div>
              <div><label htmlFor={`${z.id}-free`} className={labelCls}>Free over (৳)</label><input id={`${z.id}-free`} name="freeOver" defaultValue={z.freeOverMinor ? minorToInput(z.freeOverMinor) : ""} className={inputCls} /></div>
              <div><label htmlFor={`${z.id}-min`} className={labelCls}>Min days</label><input id={`${z.id}-min`} name="etaMinDays" type="number" defaultValue={z.etaMinDays} className={inputCls} /></div>
              <div><label htmlFor={`${z.id}-max`} className={labelCls}>Max days</label><input id={`${z.id}-max`} name="etaMaxDays" type="number" defaultValue={z.etaMaxDays} className={inputCls} /></div>
              <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={z.isActive} className="accent-burgundy" />Active</label>
              <div className="md:col-span-5"><label htmlFor={`${z.id}-d`} className={labelCls}>Districts (comma-separated, English names)</label><input id={`${z.id}-d`} name="districts" defaultValue={z.districts.join(", ")} className={inputCls} disabled={z.isDefault} /></div>
            </ActionForm>
          </Card>
        ))}
      </div>

      <Card title="Payment methods" className="mt-6">
        <ul className="space-y-1 text-sm">
          <li>Mode: <strong>{isTestPayments() ? "TEST (sandbox + internal test gateway)" : "LIVE"}</strong></li>
          <li>Enabled at checkout: {methods.join(", ")}</li>
          <li className="text-ink-soft">SSLCommerz appears once SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD are set. Direct bKash/Nagad merchant APIs are not integrated; both wallets are offered on the SSLCommerz page.</li>
        </ul>
      </Card>
    </>
  );
}
