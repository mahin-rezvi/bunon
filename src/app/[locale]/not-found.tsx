import Link from "next/link";

// Rendered inside the locale layout; locale-specific copy is kept minimal and bilingual.
export default function NotFound() {
  return (
    <div className="container-x py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-title">We couldn’t find that page · পেজটি পাওয়া যায়নি</h1>
      <p className="mx-auto mt-4 max-w-md text-ink-soft">The page may have moved, or the saree may no longer be available.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/en/sarees" className="btn-primary">Browse sarees</Link>
        <Link href="/bn/sarees" className="btn-secondary">শাড়ি দেখুন</Link>
      </div>
    </div>
  );
}
