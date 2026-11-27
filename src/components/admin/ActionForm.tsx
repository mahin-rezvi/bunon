"use client";

import { useActionState } from "react";
import type { FormResult } from "@/features/admin/products";

/** Generic admin form: server-rendered fields as children, result message + pending state here. */
export function ActionForm({
  action,
  submitLabel,
  children,
  className,
}: {
  action: (prev: FormResult, form: FormData) => Promise<FormResult>;
  submitLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="col-span-full flex items-center gap-3">
        <button disabled={pending} className="btn-primary min-h-10 px-4">{pending ? "Saving…" : submitLabel}</button>
        {state?.message ? <span role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</span> : null}
      </div>
    </form>
  );
}
