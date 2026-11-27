"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/cn";

function SwitcherLink({ locale, label, className }: { locale: string; label: string; className?: string }) {
  const pathname = usePathname() || `/${locale}`;
  const search = useSearchParams();
  const target = locale === "bn" ? "en" : "bn";
  const href = pathname.replace(/^\/(en|bn)(?=\/|$)/, `/${target}`) + (search.size ? `?${search.toString()}` : "");
  return (
    <Link
      href={href}
      hrefLang={target}
      lang={target}
      onClick={() => {
        document.cookie = `locale=${target}; path=/; max-age=31536000; samesite=lax`;
      }}
      className={cn("btn-ghost min-h-11 px-3 text-sm", className)}
    >
      {/* System font: on English pages this lone Bangla label would otherwise pull ~100 KB of web font. */}
      <span style={{ fontFamily: target === "bn" ? "system-ui, sans-serif" : undefined }}>{label}</span>
    </Link>
  );
}

export function LanguageSwitcher(props: { locale: string; label: string; className?: string }) {
  const fallbackHref = `/${props.locale === "bn" ? "en" : "bn"}`;
  return (
    <Suspense
      fallback={
        <a href={fallbackHref} className={cn("btn-ghost min-h-11 px-3 text-sm", props.className)} style={{ fontFamily: props.locale === "en" ? "system-ui, sans-serif" : undefined }}>
          {props.label}
        </a>
      }
    >
      <SwitcherLink {...props} />
    </Suspense>
  );
}
