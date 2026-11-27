import Link from "next/link";
import { IconArrow } from "@/components/ui/Icons";

export function SectionHeading({
  id,
  eyebrow,
  title,
  body,
  link,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  body?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
        <h2 id={id} className="font-display text-title text-balance">
          {title}
        </h2>
        {body ? <p className="mt-3 text-ink-soft">{body}</p> : null}
      </div>
      {link ? (
        <Link href={link.href} className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:text-burgundy">
          {link.label}
          <IconArrow className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      ) : null}
    </div>
  );
}
