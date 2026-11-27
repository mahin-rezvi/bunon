import Link from "next/link";
import { cn } from "@/lib/cn";

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-3xl">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border border-line bg-ivory p-5", className)}>
      {title ? <h2 className="mb-4 text-sm font-medium tracking-wide text-ink-soft uppercase">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border border-line bg-ivory p-5">
      <p className="text-xs tracking-wide text-ink-soft uppercase">{label}</p>
      <p className="mt-2 font-display text-3xl tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  PENDING_PAYMENT: "bg-gold/30", CONFIRMED: "bg-sage/40", PROCESSING: "bg-sage/60", SHIPPED: "bg-burgundy/15",
  DELIVERED: "bg-success/20", CANCELLED: "bg-ink/10", RETURNED: "bg-danger/15", REFUNDED: "bg-danger/10",
  PUBLISHED: "bg-success/20", DRAFT: "bg-gold/30", ARCHIVED: "bg-ink/10", PENDING: "bg-gold/30", APPROVED: "bg-success/20",
  REJECTED: "bg-ink/10", OPEN: "bg-gold/30", PAID: "bg-success/20", FAILED: "bg-danger/15", COMPLETED: "bg-success/20",
};

export function Badge({ value }: { value: string }) {
  return <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs", STATUS_TONE[value] ?? "bg-ink/10")}>{value.replace(/_/g, " ").toLowerCase()}</span>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-line bg-ivory">
      <table className="w-full min-w-[40rem] text-sm">
        <thead className="bg-ivory-deep text-left text-xs tracking-wide text-ink-soft uppercase">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ items, active }: { items: Array<{ href: string; label: string; key: string }>; active: string }) {
  return (
    <nav className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.key === active ? "page" : undefined} className={cn("whitespace-nowrap border-b-2 px-3 py-2 text-sm", i.key === active ? "border-burgundy text-burgundy" : "border-transparent text-ink-soft hover:text-ink")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export const inputCls = "field min-h-10 py-2 text-sm";
export const labelCls = "mb-1 block text-xs font-medium text-ink-soft";
