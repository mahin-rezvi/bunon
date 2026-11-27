"use client";

import { useActionState, useState } from "react";
import { transitionOrderAction } from "@/features/admin/orders";
import { inputCls, labelCls } from "./ui";

export function TransitionForm({ orderId, allowed }: { orderId: string; allowed: string[] }) {
  const [state, action, pending] = useActionState(transitionOrderAction, null);
  const [chosen, setChosen] = useState(allowed[0] ?? "");
  // After a transition the allowed list changes; never keep a status that is no longer valid.
  const to = allowed.includes(chosen) ? chosen : (allowed[0] ?? "");
  const setTo = setChosen;
  const result = state?.message ? (
    <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</p>
  ) : null;
  if (!allowed.length) {
    return (
      <div className="space-y-2">
        {result}
        <p className="text-sm text-ink-soft">This order is in a final state.</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label htmlFor="tr-to" className={labelCls}>Move to</label>
        <select id="tr-to" name="to" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls}>
          {allowed.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      {to === "SHIPPED" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="tr-carrier" className={labelCls}>Courier</label><input id="tr-carrier" name="carrier" placeholder="Pathao, Steadfast, RedX…" className={inputCls} /></div>
          <div><label htmlFor="tr-track" className={labelCls}>Tracking number</label><input id="tr-track" name="trackingNumber" className={inputCls} /></div>
          <div className="sm:col-span-2"><label htmlFor="tr-url" className={labelCls}>Tracking URL (optional)</label><input id="tr-url" name="trackingUrl" type="url" className={inputCls} /></div>
        </div>
      ) : null}
      <div>
        <label htmlFor="tr-note" className={labelCls}>Internal note (optional)</label>
        <input id="tr-note" name="note" maxLength={500} className={inputCls} />
      </div>
      {to === "CANCELLED" || to === "RETURNED" ? <p className="text-xs text-ink-soft">Stock will be returned to inventory automatically.</p> : null}
      {to === "DELIVERED" ? <p className="text-xs text-ink-soft">Cash-on-delivery orders are marked paid on delivery.</p> : null}
      <button disabled={pending} className="btn-primary min-h-10">Update status</button>
      {result}
    </form>
  );
}
