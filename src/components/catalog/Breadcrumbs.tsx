import Link from "next/link";
import { JsonLd, breadcrumbLd } from "@/lib/jsonld";
import { site } from "@/lib/site";

export function Breadcrumbs({ items }: { locale: string; items: Array<{ label: string; href?: string }> }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-xs text-ink-soft">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-1.5">
              {i > 0 ? <span aria-hidden>/</span> : null}
              {it.href ? (
                <Link href={it.href} className="hover:text-ink hover:underline underline-offset-4">
                  {it.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">{it.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(items.filter((i) => i.href).map((i) => ({ name: i.label, url: `${site.url}${i.href}` })))} />
    </>
  );
}
