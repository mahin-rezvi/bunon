"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n/dictionaries/types";
import type { Division } from "@/lib/bd-geo";
import type { CartDTO } from "@/server/cart/service";
import { formatBDT } from "@/lib/money";
import { t } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { placeOrderAction, previewTotalsAction, type PreviewResult } from "@/features/checkout/actions";

type Method = "COD" | "SSLCOMMERZ" | "TEST_GATEWAY";
type SavedAddress = { id: string; label: string; fullName: string; phone: string; division: string; district: string; upazila: string; line1: string; line2: string; postcode: string };
type Fields = {
  fullName: string; phone: string; email: string; division: string; district: string; upazila: string;
  line1: string; line2: string; postcode: string; deliveryInstructions: string;
};

export function CheckoutForm({
  locale,
  dict,
  cart,
  methods,
  divisions,
  user,
  addresses,
}: {
  locale: string;
  dict: Pick<Dictionary, "checkout" | "validation" | "cart">;
  cart: CartDTO;
  methods: Method[];
  divisions: Division[];
  user: { name: string; email: string; phone: string | null } | null;
  addresses: SavedAddress[];
}) {
  const c = dict.checkout;
  const bn = locale === "bn";
  const first = addresses[0];
  const [f, setF] = useState<Fields>({
    fullName: first?.fullName ?? user?.name ?? "",
    phone: first?.phone ?? user?.phone ?? "",
    email: user?.email ?? "",
    division: first?.division ?? "",
    district: first?.district ?? "",
    upazila: first?.upazila ?? "",
    line1: first?.line1 ?? "",
    line2: first?.line2 ?? "",
    postcode: first?.postcode ?? "",
    deliveryInstructions: "",
  });
  const [method, setMethod] = useState<Method>(methods.includes("COD") ? "COD" : methods[0]!);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>();
  const [marketing, setMarketing] = useState(false);
  const [saveAddress, setSaveAddress] = useState(!!user && addresses.length === 0);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [, startTransition] = useTransition();
  const idempotencyKey = useRef<string>("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const router = useRouter();

  useEffect(() => {
    idempotencyKey.current = crypto.randomUUID();
  }, []);

  const districts = useMemo(() => divisions.find((d) => d.en === f.division)?.districts ?? [], [divisions, f.division]);

  // Server-computed summary whenever district or coupon changes.
  useEffect(() => {
    let cancelled = false;
    startTransition(async () => {
      const res = await previewTotalsAction({ district: f.district || undefined, couponCode: coupon, locale });
      if (!cancelled) setPreview(res);
    });
    return () => {
      cancelled = true;
    };
  }, [f.district, coupon, locale]);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setF((prev) => ({ ...prev, [k]: value, ...(k === "division" ? { district: "" } : {}) }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: "" }));
  };

  const msg = (k: string) => (errors[k] ? dict.validation[errors[k] as keyof typeof dict.validation] ?? errors[k] : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError(null);
    const res = await placeOrderAction({
      ...f,
      idempotencyKey: idempotencyKey.current,
      locale,
      paymentMethod: method,
      couponCode: coupon,
      marketingConsent: marketing,
      saveAddress,
      email: f.email || undefined,
      line2: f.line2 || undefined,
      postcode: f.postcode || undefined,
      deliveryInstructions: f.deliveryInstructions || undefined,
    });
    if (res.ok) {
      // Online payments leave the site for the gateway; COD goes straight to confirmation.
      window.location.assign(res.redirectTo);
      return;
    }
    setSubmitting(false);
    setErrors(res.fields ?? {});
    const key = res.error as keyof typeof c.errors;
    setFormError(c.errors[key] ?? c.errors.generic);
    if (res.error === "stock" || res.error === "coupon") {
      idempotencyKey.current = crypto.randomUUID();
      router.refresh(); // re-render the server summary with adjusted quantities; form input is kept
    }
    requestAnimationFrame(() => {
      const firstInvalid = document.querySelector<HTMLElement>("[aria-invalid='true']");
      (firstInvalid ?? errorRef.current)?.focus();
    });
  };

  const field = (k: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={`co-${k}`} className="field-label">
        {label}
        {props.required === false ? <span className="font-normal text-ink-soft"> ({bn ? "ঐচ্ছিক" : "optional"})</span> : null}
      </label>
      <input
        id={`co-${k}`}
        name={k}
        value={f[k]}
        onChange={set(k)}
        className="field"
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `co-${k}-err` : hint ? `co-${k}-hint` : undefined}
        {...props}
        required={props.required !== false}
      />
      {hint && !errors[k] ? <p id={`co-${k}-hint`} className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
      {errors[k] ? <p id={`co-${k}-err`} className="field-error">{msg(k)}</p> : null}
    </div>
  );

  const methodInfo: Record<Method, { title: string; desc: string }> = {
    COD: { title: c.cod, desc: c.codDesc },
    SSLCOMMERZ: { title: c.sslcommerz, desc: c.sslcommerzDesc },
    TEST_GATEWAY: { title: c.testGateway, desc: c.testGatewayDesc },
  };

  const couponMessage = preview?.coupon
    ? preview.coupon.ok
      ? t(c.couponApplied, { code: preview.coupon.code })
      : c.errors.coupon
    : null;

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <div className="space-y-10">
        <p ref={errorRef} tabIndex={-1} role="alert" className={cn("border-l-2 border-danger bg-danger/5 p-4 text-danger", !formError && "hidden")}>
          {formError}
        </p>

        <fieldset className="space-y-4">
          <legend className="mb-4 font-display text-2xl">{c.contact}</legend>
          {field("fullName", c.name, { autoComplete: "name", maxLength: 100 })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("phone", c.phone, { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20 }, c.phoneHint)}
            {field("email", c.email, { type: "email", autoComplete: "email", required: method !== "COD", maxLength: 200 }, c.emailHint)}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-4 font-display text-2xl">{c.delivery}</legend>
          {addresses.length ? (
            <div>
              <label htmlFor="co-saved" className="field-label">{c.savedAddresses}</label>
              <select
                id="co-saved"
                className="field"
                defaultValue={addresses[0]?.id}
                onChange={(e) => {
                  const a = addresses.find((x) => x.id === e.target.value);
                  if (a) setF((prev) => ({ ...prev, ...a }));
                }}
              >
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>{`${a.label} — ${a.line1}, ${a.district}`}</option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-division" className="field-label">{c.division}</label>
              <select id="co-division" name="division" value={f.division} onChange={set("division")} required className="field" aria-invalid={!!errors.division}>
                <option value="">{c.selectDivision}</option>
                {divisions.map((d) => (
                  <option key={d.en} value={d.en}>{bn ? d.bn : d.en}</option>
                ))}
              </select>
              {errors.division ? <p className="field-error">{msg("division")}</p> : null}
            </div>
            <div>
              <label htmlFor="co-district" className="field-label">{c.district}</label>
              <select id="co-district" name="district" value={f.district} onChange={set("district")} required disabled={!f.division} className="field" aria-invalid={!!errors.district}>
                <option value="">{c.selectDistrict}</option>
                {districts.map((d) => (
                  <option key={d.en} value={d.en}>{bn ? d.bn : d.en}</option>
                ))}
              </select>
              {errors.district ? <p className="field-error">{msg("district")}</p> : null}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            {field("upazila", c.upazila, { autoComplete: "address-level3", maxLength: 80 })}
            {field("postcode", c.postcode, { inputMode: "numeric", autoComplete: "postal-code", maxLength: 4, required: false })}
          </div>
          {field("line1", c.address, { autoComplete: "address-line1", maxLength: 200 })}
          {field("line2", c.address2, { autoComplete: "address-line2", maxLength: 200, required: false })}
          <div>
            <label htmlFor="co-instructions" className="field-label">{c.instructions}</label>
            <textarea id="co-instructions" name="deliveryInstructions" value={f.deliveryInstructions} onChange={set("deliveryInstructions")} maxLength={300} rows={2} placeholder={c.instructionsHint} className="field" />
          </div>
          {user ? (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="size-4.5 accent-burgundy" />
              {c.saveAddress}
            </label>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-display text-2xl">{c.payment}</legend>
          <div className="space-y-3">
            {methods.map((m) => (
              <label key={m} className={cn("flex cursor-pointer gap-4 border p-4 transition-colors", method === m ? "border-burgundy bg-paper" : "border-line-strong hover:border-ink")}>
                <input type="radio" name="paymentMethod" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 size-4.5 accent-burgundy" />
                <span>
                  <span className="block font-medium">{methodInfo[m].title}</span>
                  <span className="block text-sm text-ink-soft">{methodInfo[m].desc}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 size-4.5 accent-burgundy" />
          {c.marketing}
        </label>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="summary-title">
        <div className="card-surface p-5 sm:p-6">
          <h2 id="summary-title" className="font-display text-2xl">{c.summary}</h2>
          <ul className="mt-4 divide-y divide-line">
            {cart.lines.filter((l) => l.available).map((l) => (
              <li key={l.variantId} className="flex gap-3 py-3">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-ivory-deep">
                  {l.imageUrl ? <Image src={l.imageUrl} alt="" fill sizes="56px" className="object-cover" /> : null}
                  <span className="absolute -top-0 -right-0 grid min-w-5 place-items-center bg-ink px-1 text-[0.7rem] leading-5 text-ivory">{l.quantity}</span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="text-ink-soft">{l.colorName}</p>
                </div>
                <span className="text-sm tabular-nums">{formatBDT(l.lineTotalMinor, locale)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex gap-2">
            <label htmlFor="co-coupon" className="sr-only">{c.coupon}</label>
            <input
              id="co-coupon"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder={c.coupon}
              className="field min-h-11 uppercase"
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setCoupon(couponInput.trim() || undefined);
                }
              }}
            />
            {coupon ? (
              <button type="button" className="btn-secondary min-h-11 px-4" onClick={() => { setCoupon(undefined); setCouponInput(""); }}>{c.removeCoupon}</button>
            ) : (
              <button type="button" className="btn-secondary min-h-11 px-4" onClick={() => setCoupon(couponInput.trim() || undefined)}>{c.applyCoupon}</button>
            )}
          </div>
          {couponMessage ? (
            <p role="status" className={cn("mt-2 text-sm", preview?.coupon?.ok ? "text-success" : "text-danger")}>{couponMessage}</p>
          ) : null}

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt>{c.subtotal}</dt><dd className="tabular-nums">{formatBDT(preview?.subtotalMinor ?? cart.subtotalMinor, locale)}</dd></div>
            {preview?.discountMinor ? (
              <div className="flex justify-between text-success"><dt>{c.discount}</dt><dd className="tabular-nums">− {formatBDT(preview.discountMinor, locale)}</dd></div>
            ) : null}
            <div className="flex justify-between">
              <dt>{c.shipping}</dt>
              <dd className="tabular-nums">
                {preview?.shippingMinor == null ? <span className="text-ink-soft">{c.shippingSelectDistrict}</span> : preview.shippingMinor === 0 ? c.free : formatBDT(preview.shippingMinor, locale)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-medium">
              <dt>{c.total}</dt>
              <dd className="tabular-nums" aria-live="polite">{formatBDT(preview?.totalMinor ?? cart.subtotalMinor, locale)}</dd>
            </div>
          </dl>
          {preview?.eta ? <p className="mt-2 text-xs text-ink-soft">{t(c.eta, { min: preview.eta.min, max: preview.eta.max })}</p> : null}

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full">
            {submitting ? c.placing : method === "COD" ? c.placeOrder : c.placeOrderPay}
          </button>
          <p className="mt-3 text-xs text-ink-soft">{c.secureNote}</p>
          <p className="mt-2 text-xs text-ink-soft">{c.terms}</p>
        </div>
      </aside>
    </form>
  );
}
