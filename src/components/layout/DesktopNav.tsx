"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { IconChevron } from "@/components/ui/Icons";
import type { buildNav } from "./nav-data";

/** Desktop mega-menu: disclosure pattern (button + panel), hover-intent and keyboard support. */
export function DesktopNav({ label, nav }: { label: string; nav: ReturnType<typeof buildNav> }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  // Close when the route changes (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  const hover = (next: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), next ? 80 : 160);
  };

  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        <li>
          <div ref={wrapRef} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((o) => !o)}
              className="flex min-h-11 items-center gap-1 px-3 text-sm tracking-wide hover:text-burgundy"
            >
              {label}
              <IconChevron className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            <div
              id={panelId}
              hidden={!open}
              className="absolute inset-x-0 top-full border-y border-line bg-ivory shadow-[0_24px_40px_-30px_rgb(40_34_31/0.35)]"
            >
              <div className="container-x grid grid-cols-4 gap-10 py-10">
                {nav.sareeGroups.map((g) => (
                  <div key={g.title}>
                    <p className="eyebrow mb-4">{g.title}</p>
                    <ul className="space-y-2.5">
                      {g.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} className="text-sm hover:text-burgundy hover:underline underline-offset-4">
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className="texture-weave flex flex-col justify-end p-6">
                  <Link href={nav.allSarees.href} className="font-display text-2xl text-burgundy hover:underline underline-offset-4">
                    {nav.allSarees.label} →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </li>
        {nav.primary.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex min-h-11 items-center px-3 text-sm tracking-wide hover:text-burgundy">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
