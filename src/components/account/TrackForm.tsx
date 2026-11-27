"use client";

import { useActionState } from "react";
import { trackOrderAction } from "@/features/orders/actions";
import { formatDate, t } from "@/i18n/format";

export function TrackForm({
  locale, defaultNumber, s, statuses, v,
}: {
  locale: string;
  defaultNumber?: string;
  s: Record<string, string>;
  statuses: Record<string, string>;
  v: Record<string, string>;
}) {
  const [state, action, pending] = useActionState(trackOrderAction, null);
  return (
    <div className="space-y-8">
      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="tr-number" className="field-label">{s.orderNumber}</label>
          <input id="tr-number" name="orderNumber" defaultValue={defaultNumber} placeholder="BN-2026-000123" required className="field uppercase" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="tr-phone" className="field-label">{s.phone}</label>
          <input id="tr-phone" name="phone" type="tel" inputMode="tel" required className="field" autoComplete="tel" aria-describedby="tr-phone-hint" />
          <p id="tr-phone-hint" className="mt-1 text-xs text-ink-soft">{s.phoneHint}</p>
        </div>
        {state && !state.ok ? <p role="alert" className="field-error">{v[state.error] ?? s.notFound}</p> : null}
        <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">{s.submit}</button>
      </form>

      {state?.ok ? (
        <section className="card-surface p-6" aria-live="polite">
          <p className="font-display text-2xl">{state.order.number}</p>
          <p className="mt-1">
            {s.status}: <strong>{statuses[state.order.status]}</strong>
          </p>
          <p className="mt-1 text-sm text-ink-soft">{t(s.eta!, { min: state.order.shippingEtaMinDays, max: state.order.shippingEtaMaxDays })}</p>
          {state.order.shipment?.trackingNumber ? (
            <p className="mt-2 text-sm">
              {state.order.shipment.carrier} · {state.order.shipment.trackingNumber}
            </p>
          ) : null}
          <ol className="mt-5 space-y-2 border-l border-line pl-5 text-sm">
            {state.order.events.map((e, i) => (
              <li key={i}>
                <span className="font-medium">{statuses[e.toStatus]}</span>
                <span className="text-ink-soft"> · {formatDate(e.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
