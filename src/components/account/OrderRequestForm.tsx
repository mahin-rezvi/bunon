"use client";

import { useActionState } from "react";
import { orderRequestAction } from "@/features/orders/actions";

type Strings = {
  requestType: string; requestReason: string; requestSubmit: string; requestSent: string;
  types: Record<string, string>; errors: Record<string, string>; title: string;
};

export function OrderRequestForm({ orderNumber, accessToken, types, strings: s }: { orderNumber: string; accessToken?: string | null; types: string[]; strings: Strings }) {
  const [state, action, pending] = useActionState(orderRequestAction, null);
  if (state?.ok) return <p role="status" className="border-l-2 border-sage pl-4 text-sage-text">{s.requestSent}</p>;
  return (
    <details className="group border border-line bg-paper">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium">
        {s.title}
        <span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span>
      </summary>
      <form action={action} className="space-y-4 border-t border-line p-4">
        <input type="hidden" name="orderNumber" value={orderNumber} />
        {accessToken ? <input type="hidden" name="accessToken" value={accessToken} /> : null}
        <div>
          <label htmlFor="req-type" className="field-label">{s.requestType}</label>
          <select id="req-type" name="type" className="field">
            {types.map((t) => (
              <option key={t} value={t}>{s.types[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="req-reason" className="field-label">{s.requestReason}</label>
          <textarea id="req-reason" name="reason" required minLength={5} maxLength={1000} rows={3} className="field" />
        </div>
        {state?.error ? <p role="alert" className="field-error">{s.errors[state.error] ?? state.error}</p> : null}
        <button type="submit" disabled={pending} className="btn-primary">{s.requestSubmit}</button>
      </form>
    </details>
  );
}
