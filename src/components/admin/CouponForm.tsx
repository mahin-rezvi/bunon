"use client";

import { useActionState } from "react";
import { createCouponAction } from "@/features/admin/marketing";
import { inputCls, labelCls } from "./ui";

export function CouponForm() {
  const [state, action, pending] = useActionState(createCouponAction, null);
  const f = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={`c-${name}`} className={labelCls}>{label}</label><input id={`c-${name}`} name={name} className={inputCls} {...props} /></div>
  );
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {f("code", "Code", { required: true, placeholder: "EID2027", className: `${inputCls} uppercase` })}
      <div>
        <label htmlFor="c-type" className={labelCls}>Type</label>
        <select id="c-type" name="type" className={inputCls}><option value="PERCENT">Percent off</option><option value="FIXED">Fixed amount (৳)</option><option value="FREE_SHIPPING">Free delivery</option></select>
      </div>
      {f("value", "Value (% or ৳)", { inputMode: "decimal" })}
      {f("minSubtotal", "Minimum subtotal (৳)", { inputMode: "decimal" })}
      {f("maxDiscount", "Max discount (৳, % only)", { inputMode: "decimal" })}
      {f("usageLimit", "Total uses", { type: "number", min: 1 })}
      {f("perCustomerLimit", "Uses per customer", { type: "number", min: 1 })}
      {f("startsAt", "Starts", { type: "date" })}
      {f("endsAt", "Ends", { type: "date" })}
      {f("description", "Internal description")}
      <div className="flex items-center gap-3 lg:col-span-5">
        <button disabled={pending} className="btn-primary min-h-10 px-4">Create coupon</button>
        {state?.message ? <span role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</span> : null}
      </div>
    </form>
  );
}
