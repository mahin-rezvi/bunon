import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/types";
import type { getViewableOrder } from "@/server/orders/access";
import { canRequestCancellation, canRequestReturn } from "@/server/orders/state-machine";
import { formatBDT } from "@/lib/money";
import { formatDate, t } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { retryPaymentAction, switchToCodAction } from "@/features/orders/actions";
import { OrderRequestForm } from "./OrderRequestForm";

type Order = NonNullable<Awaited<ReturnType<typeof getViewableOrder>>>;

const STEPS = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export function OrderDetail({ order: o, locale, dict, accessToken, showThanks }: { order: Order; locale: string; dict: Dictionary; accessToken?: string | null; showThanks?: boolean }) {
  const d = dict.order;
  const bn = locale === "bn";
  const tParam = accessToken ? `?t=${encodeURIComponent(accessToken)}` : "";
  const stepIndex = STEPS.indexOf(o.status as (typeof STEPS)[number]);
  const awaitingOnline = o.status === "PENDING_PAYMENT";
  const reservationLive = !!o.reservationExpiresAt && o.reservationExpiresAt > new Date() && !o.stockReleased;
  const openRequest = o.requests.find((r) => r.status === "OPEN");
  const requestTypes = [
    ...(canRequestCancellation(o.status) ? ["CANCELLATION"] : []),
    ...(canRequestReturn(o.status, o.shipment?.deliveredAt ?? null) ? ["RETURN", "EXCHANGE"] : []),
  ];
  const canInvoice = !["PENDING_PAYMENT", "CANCELLED"].includes(o.status) || o.paymentStatus === "PAID";

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div className="space-y-10">
        <header>
          {showThanks ? <p className="eyebrow mb-2">{t(d.thanks, { name: o.customerName.split(" ")[0]! })}</p> : null}
          <h1 className="font-display text-title">{o.number}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {dict.account.orderDate}: {formatDate(o.placedAt, locale, { dateStyle: "long", timeStyle: "short" })}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-burgundy px-3 py-1 text-ivory">{d.statuses[o.status]}</span>
            <span className="rounded-full border border-line-strong px-3 py-1">
              {d.paymentStatus}: {d.paymentStatuses[o.paymentStatus]} · {d.methods[o.paymentMethod]}
            </span>
          </div>
        </header>

        {awaitingOnline ? (
          <div className="border-l-2 border-gold bg-paper p-5">
            <p>{o.paymentStatus === "FAILED" ? d.paymentFailed : d.awaitingPayment}</p>
            {reservationLive ? (
              <div className="mt-4 flex flex-wrap gap-3">
                <form action={retryPaymentAction}>
                  <input type="hidden" name="number" value={o.number} />
                  {accessToken ? <input type="hidden" name="t" value={accessToken} /> : null}
                  <button className="btn-primary min-h-11">{d.retryPayment}</button>
                </form>
                <form action={switchToCodAction}>
                  <input type="hidden" name="number" value={o.number} />
                  {accessToken ? <input type="hidden" name="t" value={accessToken} /> : null}
                  <button className="btn-secondary min-h-11">{d.switchToCod}</button>
                </form>
              </div>
            ) : null}
          </div>
        ) : null}

        {stepIndex >= 0 ? (
          <ol className="grid grid-cols-4 gap-2" aria-label={d.timeline}>
            {STEPS.map((s, i) => (
              <li key={s} className="text-xs sm:text-sm">
                <span className={cn("mb-2 block h-1", i <= stepIndex ? "bg-burgundy" : "bg-line")} aria-hidden />
                <span className={i <= stepIndex ? "font-medium" : "text-ink-soft"}>{d.statuses[s]}</span>
                {i === stepIndex ? <span className="sr-only"> (current)</span> : null}
              </li>
            ))}
          </ol>
        ) : null}

        {o.shipment?.trackingNumber ? (
          <p className="text-sm">
            {o.shipment.carrier} · {o.shipment.trackingNumber}
            {o.shipment.trackingUrl ? (
              <>
                {" "}
                <a href={o.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="link-underline">{d.track}</a>
              </>
            ) : null}
          </p>
        ) : null}

        <section aria-labelledby="items-title">
          <h2 id="items-title" className="mb-4 font-display text-2xl">{d.items}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {o.items.map((it) => (
              <li key={it.id} className="flex gap-4 py-4">
                <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-ivory-deep">
                  {it.imageUrl ? <Image src={it.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/${locale}/product/${it.productSlug}`} className="font-medium hover:underline">{bn ? it.nameBn : it.nameEn}</Link>
                  <p className="text-sm text-ink-soft">{bn ? it.colorNameBn : it.colorNameEn} · {it.sku} · × {it.quantity}</p>
                </div>
                <span className="tabular-nums">{formatBDT(it.lineTotalMinor, locale)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="timeline-title">
          <h2 id="timeline-title" className="mb-4 font-display text-2xl">{d.timeline}</h2>
          <ol className="space-y-3 border-l border-line pl-5">
            {o.events.map((e) => (
              <li key={e.id} className="relative text-sm">
                <span className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full bg-burgundy" aria-hidden />
                <span className="font-medium">{d.statuses[e.toStatus]}</span>
                <span className="text-ink-soft"> · {formatDate(e.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
              </li>
            ))}
          </ol>
        </section>

        {openRequest ? (
          <p className="border-l-2 border-gold pl-4 text-sm">{d.requestOpen} ({d.requestTypes[openRequest.type]})</p>
        ) : requestTypes.length ? (
          <OrderRequestForm
            orderNumber={o.number}
            accessToken={accessToken}
            types={requestTypes}
            strings={{
              title: requestTypes[0] === "CANCELLATION" ? d.requestCancel : d.requestReturn,
              requestType: d.requestType, requestReason: d.requestReason, requestSubmit: d.requestSubmit, requestSent: d.requestSent,
              types: d.requestTypes, errors: dict.validation,
            }}
          />
        ) : null}
      </div>

      <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
        <div className="card-surface p-5">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt>{dict.checkout.subtotal}</dt><dd className="tabular-nums">{formatBDT(o.subtotalMinor, locale)}</dd></div>
            {o.discountMinor ? (
              <div className="flex justify-between text-success"><dt>{dict.checkout.discount} {o.couponCode ? `(${o.couponCode})` : ""}</dt><dd className="tabular-nums">− {formatBDT(o.discountMinor, locale)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt>{dict.checkout.shipping}</dt><dd className="tabular-nums">{o.shippingMinor ? formatBDT(o.shippingMinor, locale) : dict.checkout.free}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-medium"><dt>{dict.checkout.total}</dt><dd className="tabular-nums">{formatBDT(o.totalMinor, locale)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-ink-soft">{t(dict.checkout.eta, { min: o.shippingEtaMinDays, max: o.shippingEtaMaxDays })}</p>
        </div>
        <div className="card-surface p-5 text-sm">
          <h2 className="mb-2 font-medium">{d.deliverTo}</h2>
          <address className="not-italic text-ink-soft">
            {o.customerName}<br />
            {o.phone}<br />
            {o.line1}{o.line2 ? `, ${o.line2}` : ""}<br />
            {o.upazila}, {o.district}<br />
            {o.division}{o.postcode ? ` ${o.postcode}` : ""}
          </address>
        </div>
        {canInvoice ? (
          <a href={`/api/orders/${o.number}/invoice${tParam}`} className="btn-secondary w-full">{d.invoice}</a>
        ) : null}
      </aside>
    </div>
  );
}
