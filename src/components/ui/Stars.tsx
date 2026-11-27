import { IconStar } from "./Icons";

export function Stars({ value, label, size = "size-4" }: { value: number; label: string; size?: string }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5 text-gold-text" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <IconStar key={i} filled={i <= rounded} className={size} />
      ))}
    </span>
  );
}
