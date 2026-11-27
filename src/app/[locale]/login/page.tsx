import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/server/auth/session";
import { LoginForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(next?.startsWith("/") && !next.startsWith("//") ? next : `/${locale}/account`);
  const dict = getDictionary(locale);
  return (
    <div className="container-x flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="mb-8 font-display text-title">{dict.auth.signInTitle}</h1>
        <LoginForm locale={locale} next={next} s={dict.auth} v={dict.validation} />
      </div>
    </div>
  );
}
