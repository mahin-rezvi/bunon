import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/server/auth/session";
import { RegisterForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function RegisterPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (await getCurrentUser()) redirect(`/${locale}/account`);
  const { next } = await searchParams;
  const dict = getDictionary(locale);
  return (
    <div className="container-x flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="mb-8 font-display text-title">{dict.auth.registerTitle}</h1>
        <RegisterForm locale={locale} next={next} s={dict.auth} v={dict.validation} />
      </div>
    </div>
  );
}
