"use client";

import { useEffect } from "react";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-x py-28 text-center" role="alert">
      <h1 className="font-display text-title">Something went wrong · কিছু একটা সমস্যা হয়েছে</h1>
      <p className="mx-auto mt-4 max-w-md text-ink-soft">
        Please try again. If it keeps happening, contact us{error.digest ? ` with reference ${error.digest}` : ""}.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-8">Try again · আবার চেষ্টা করুন</button>
    </div>
  );
}
