"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction } from "@/features/auth/actions";

type Strings = Record<string, string>;

function Field({
  name, label, type = "text", autoComplete, defaultValue, error, hint, required = true,
}: { name: string; label: string; type?: string; autoComplete?: string; defaultValue?: string; error?: string | null; hint?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={`auth-${name}`} className="field-label">{label}</label>
      <input
        id={`auth-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required={required}
        className="field"
        aria-invalid={!!error}
        aria-describedby={error ? `auth-${name}-err` : hint ? `auth-${name}-hint` : undefined}
      />
      {hint && !error ? <p id={`auth-${name}-hint`} className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
      {error ? <p id={`auth-${name}-err`} className="field-error">{error}</p> : null}
    </div>
  );
}

export function LoginForm({ locale, next, s, v }: { locale: string; next?: string; s: Strings; v: Strings }) {
  const [state, action, pending] = useActionState(loginAction, null);
  const fe = (k: string) => (state?.fields?.[k] ? v[state.fields[k]!] ?? state.fields[k] : null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state?.error ? <p role="alert" className="border-l-2 border-danger bg-danger/5 p-3 text-sm text-danger">{s[state.error] ?? s.invalid}</p> : null}
      <Field name="email" type="email" label={s.email!} autoComplete="email" defaultValue={state?.values?.email} error={fe("email")} />
      <Field name="password" type="password" label={s.password!} autoComplete="current-password" error={fe("password")} />
      <button type="submit" disabled={pending} className="btn-primary w-full">{s.signIn}</button>
      <p className="text-center text-sm text-ink-soft">
        {s.noAccount}{" "}
        <Link href={`/${locale}/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-underline text-ink">{s.register}</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ locale, next, s, v }: { locale: string; next?: string; s: Strings; v: Strings }) {
  const [state, action, pending] = useActionState(registerAction, null);
  const fe = (k: string) => (state?.fields?.[k] ? v[state.fields[k]!] ?? state.fields[k] : null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state?.error ? <p role="alert" className="border-l-2 border-danger bg-danger/5 p-3 text-sm text-danger">{s[state.error] ?? state.error}</p> : null}
      <Field name="name" label={s.name!} autoComplete="name" defaultValue={state?.values?.name} error={fe("name")} />
      <Field name="email" type="email" label={s.email!} autoComplete="email" defaultValue={state?.values?.email} error={fe("email")} />
      <Field name="phone" type="tel" label={s.phone!} autoComplete="tel" defaultValue={state?.values?.phone} error={fe("phone")} required={false} />
      <Field name="password" type="password" label={s.password!} autoComplete="new-password" hint={s.passwordHint} error={fe("password")} />
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input type="checkbox" name="marketingConsent" className="mt-0.5 size-4.5 accent-burgundy" />
        {s.marketing}
      </label>
      <button type="submit" disabled={pending} className="btn-primary w-full">{s.register}</button>
      <p className="text-center text-sm text-ink-soft">
        {s.haveAccount}{" "}
        <Link href={`/${locale}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-underline text-ink">{s.signIn}</Link>
      </p>
    </form>
  );
}
