"use client";

import { useActionState, useState } from "react";
import type { Division } from "@/lib/bd-geo";
import { addAddressAction } from "@/features/account/actions";

export function AddressForm({ locale, divisions, s, v }: { locale: string; divisions: Division[]; s: Record<string, string>; v: Record<string, string> }) {
  const [state, action, pending] = useActionState(addAddressAction, null);
  const [division, setDivision] = useState("");
  const bn = locale === "bn";
  const err = (k: string) => (state?.fields?.[k] ? <p className="field-error">{v[state.fields[k]!] ?? state.fields[k]}</p> : null);
  const districts = divisions.find((d) => d.en === division)?.districts ?? [];
  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`ad-${name}`} className="field-label">{label}</label>
      <input id={`ad-${name}`} name={name} className="field" aria-invalid={!!state?.fields?.[name]} {...props} />
      {err(name)}
    </div>
  );

  return (
    <details className="group border border-line bg-paper" open={!!state?.fields}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-medium">
        {s.addAddress}
        <span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span>
      </summary>
      <form action={action} key={state?.ok ? "reset" : "form"} className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
        {state?.ok ? <p role="status" className="text-success sm:col-span-2">{s.saved}</p> : null}
        {input("label", s.label!, { defaultValue: "Home", required: true, maxLength: 40 })}
        {input("fullName", s.name!, { required: true, autoComplete: "name" })}
        {input("phone", s.phone!, { required: true, type: "tel", autoComplete: "tel" })}
        <div>
          <label htmlFor="ad-division" className="field-label">{s.division}</label>
          <select id="ad-division" name="division" required className="field" value={division} onChange={(e) => setDivision(e.target.value)}>
            <option value="">{s.selectDivision}</option>
            {divisions.map((d) => <option key={d.en} value={d.en}>{bn ? d.bn : d.en}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ad-district" className="field-label">{s.district}</label>
          <select id="ad-district" name="district" required className="field" disabled={!division}>
            <option value="">{s.selectDistrict}</option>
            {districts.map((d) => <option key={d.en} value={d.en}>{bn ? d.bn : d.en}</option>)}
          </select>
          {err("district")}
        </div>
        {input("upazila", s.upazila!, { required: true })}
        {input("postcode", s.postcode!, { inputMode: "numeric", maxLength: 4 })}
        <div className="sm:col-span-2">{input("line1", s.address!, { required: true, autoComplete: "address-line1" })}</div>
        <div className="sm:col-span-2">{input("line2", s.address2!, { autoComplete: "address-line2" })}</div>
        <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="isDefault" className="size-4.5 accent-burgundy" /> {s.makeDefault}
        </label>
        <button type="submit" disabled={pending} className="btn-primary sm:col-span-2 sm:w-fit">{s.save}</button>
      </form>
    </details>
  );
}
