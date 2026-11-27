"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useVariant } from "./VariantContext";
import { IconChevron, IconZoom } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import { t } from "@/i18n/format";

export type GalleryImage = { url: string; alt: string; width: number; height: number };

/**
 * Accessible product gallery: thumbnails as buttons, arrow-key and swipe navigation,
 * and an inspection zoom that loads a high-resolution rendition only on demand.
 */
export function ProductGallery({
  images,
  strings,
  demoLabel,
}: {
  images: GalleryImage[];
  strings: { galleryLabel: string; imageOf: string; zoomHint: string; previous: string; next: string };
  demoLabel?: string;
}) {
  const { selected } = useVariant();
  const [index, setIndex] = useState(selected.imageIndex ?? 0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const touchX = useRef<number | null>(null);
  const total = images.length;
  const current = images[index] ?? images[0];

  const [lastVariantImage, setLastVariantImage] = useState(selected.imageIndex);
  if (selected.imageIndex !== lastVariantImage) {
    setLastVariantImage(selected.imageIndex);
    if (selected.imageIndex != null) {
      setIndex(selected.imageIndex);
      setZoom(false);
    }
  }

  const go = (delta: number) => {
    setZoom(false);
    setIndex((i) => (i + delta + total) % total);
  };

  const moveOrigin = (clientX: number, clientY: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setOrigin(`${(((clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  };

  if (!current) return null;

  return (
    <section aria-label={strings.galleryLabel} aria-roledescription="carousel" className="lg:sticky lg:top-28">
      <div
        className={cn("relative aspect-[4/5] touch-pan-y overflow-hidden bg-ivory-deep select-none", zoom ? "cursor-zoom-out" : "cursor-zoom-in")}
        tabIndex={0}
        role="group"
        aria-roledescription="slide"
        aria-label={t(strings.imageOf, { n: index + 1, total })}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
          else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setZoom((z) => !z);
          } else if (e.key === "Escape") setZoom(false);
        }}
        onClick={(e) => {
          moveOrigin(e.clientX, e.clientY, e.currentTarget);
          setZoom((z) => !z);
        }}
        onPointerMove={(e) => {
          if (zoom) moveOrigin(e.clientX, e.clientY, e.currentTarget);
        }}
        onMouseLeave={() => setZoom(false)}
        onTouchStart={(e) => {
          touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (zoom || touchX.current == null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
          if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        <Image
          key={current.url}
          src={current.url}
          alt={current.alt}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          quality={75}
          preload={index === (selected.imageIndex ?? 0)}
          className={cn("object-cover transition-transform duration-300", zoom && "opacity-0")}
        />
        {zoom ? (
          // High-res rendition, requested only when the shopper actually zooms.
          <Image
            src={current.url}
            alt=""
            fill
            sizes="(min-width: 1024px) 110vw, 220vw"
            quality={85}
            className="object-cover"
            style={{ transform: "scale(2.4)", transformOrigin: origin }}
          />
        ) : null}
        <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 bg-paper/85 px-2.5 py-1.5 text-xs">
          <IconZoom className="size-4" />
          <span className="max-sm:sr-only">{strings.zoomHint}</span>
        </span>
        {demoLabel ? (
          <span className="pointer-events-none absolute top-3 left-3 bg-ink/70 px-2 py-1 text-[0.65rem] tracking-wide text-ivory">{demoLabel}</span>
        ) : null}
        {total > 1 ? (
          <>
            <button
              type="button"
              aria-label={strings.previous}
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-paper/80 hover:bg-paper"
            >
              <IconChevron dir="left" />
            </button>
            <button
              type="button"
              aria-label={strings.next}
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-paper/80 hover:bg-paper"
            >
              <IconChevron dir="right" />
            </button>
          </>
        ) : null}
      </div>

      <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {images.map((img, i) => (
          <li key={img.url} className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setZoom(false);
                setIndex(i);
              }}
              aria-label={t(strings.imageOf, { n: i + 1, total })}
              aria-current={i === index}
              className={cn("relative block aspect-[4/5] w-16 overflow-hidden border-2 sm:w-20", i === index ? "border-burgundy" : "border-transparent opacity-75 hover:opacity-100")}
            >
              <Image src={img.url} alt="" fill sizes="80px" quality={60} className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
