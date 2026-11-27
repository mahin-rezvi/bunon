import { discountPercent, formatBDT } from "@/lib/money";
import { cn } from "@/lib/cn";

/** Accessible price: sale price first, original announced as "was". Server- and client-safe. */
export function Price({
  priceMinor,
  compareAtMinor,
  locale,
  className,
  size = "md",
  saleLabel,
}: {
  priceMinor: number;
  compareAtMinor?: number | null;
  locale: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  saleLabel?: string;
}) {
  const pct = discountPercent(compareAtMinor, priceMinor);
  const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" };
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5", sizes[size], className)}>
      <span className={cn("font-medium tabular-nums", pct ? "text-burgundy" : "text-ink")}>{formatBDT(priceMinor, locale)}</span>
      {pct ? (
        <>
          <s className="text-ink-soft text-[0.85em] tabular-nums">
            <span className="sr-only">{locale === "bn" ? "আগের দাম " : "Was "}</span>
            {formatBDT(compareAtMinor!, locale)}
          </s>
          {saleLabel ? <span className="text-[0.75em] font-medium text-burgundy">{saleLabel.replace("{percent}", String(pct))}</span> : null}
        </>
      ) : null}
    </span>
  );
}
