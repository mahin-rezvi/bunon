"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { getReviewEligibility, submitReviewAction, type ReviewEligibility } from "@/features/reviews/actions";
import { IconStar } from "@/components/ui/Icons";

type Strings = {
  writeReview: string; reviewSignIn: string; reviewOnlyBuyers: string; reviewPending: string; rating: string;
  reviewTitle: string; reviewBody: string; submitReview: string; signIn: string; loading: string; already: string;
  validation: Record<string, string>;
};

export function ReviewForm({ productId, locale, returnTo, strings: s }: { productId: string; locale: string; returnTo: string; strings: Strings }) {
  const [eligibility, setEligibility] = useState<ReviewEligibility | "loading" | null>(null);
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState(submitReviewAction, null);

  if (state?.ok) return <p className="border-l-2 border-sage pl-4 text-sage-text">{s.reviewPending}</p>;

  if (eligibility === null || eligibility === "loading") {
    return (
      <button
        type="button"
        className="btn-secondary"
        disabled={eligibility === "loading"}
        onClick={async () => {
          setEligibility("loading");
          setEligibility(await getReviewEligibility(productId));
        }}
      >
        {eligibility === "loading" ? s.loading : s.writeReview}
      </button>
    );
  }
  if (eligibility === "signin") {
    return (
      <p className="text-ink-soft">
        {s.reviewSignIn}{" "}
        <Link href={`/${locale}/login?next=${encodeURIComponent(returnTo)}`} className="link-underline text-ink">{s.signIn}</Link>
      </p>
    );
  }
  if (eligibility === "not-buyer") return <p className="text-ink-soft">{s.reviewOnlyBuyers}</p>;
  if (eligibility === "already") return <p className="text-ink-soft">{s.already}</p>;

  const err = (k: string) => (state?.errors?.[k] ? s.validation[state.errors[k]!] ?? state.errors[k] : null);

  return (
    <form action={action} className="max-w-xl space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <fieldset>
        <legend className="field-label">{s.rating}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer text-gold-text">
              <input type="radio" name="rating" value={n} className="peer sr-only" required onChange={() => setRating(n)} />
              <span className="grid size-11 place-items-center rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-burgundy">
                <IconStar filled={n <= rating} className="size-7" />
              </span>
              <span className="sr-only">{n}/5</span>
            </label>
          ))}
        </div>
        {err("rating") ? <p className="field-error">{err("rating")}</p> : null}
      </fieldset>
      <div>
        <label htmlFor="review-title" className="field-label">{s.reviewTitle}</label>
        <input id="review-title" name="title" maxLength={120} className="field" />
      </div>
      <div>
        <label htmlFor="review-body" className="field-label">{s.reviewBody}</label>
        <textarea id="review-body" name="body" required minLength={10} maxLength={2000} rows={5} className="field" aria-invalid={!!err("body")} />
        {err("body") ? <p className="field-error">{err("body")}</p> : null}
      </div>
      {err("_form") ? <p className="field-error" role="alert">{err("_form")}</p> : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? s.loading : s.submitReview}
      </button>
    </form>
  );
}
