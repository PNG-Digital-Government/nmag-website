"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown if a page's content can't be loaded (for example, the backend is unreachable). */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="blk">
      <div className="wrap">
        <div className="notice bad" role="alert">
          <h3>This page couldn&apos;t load</h3>
          <p>Something went wrong while loading the museum&apos;s content. Please try again in a moment.</p>
          <p style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1rem" }}>
            <button className="btn btn-primary btn-sm" type="button" onClick={reset}>
              Try again
            </button>
            <Link className="btn btn-outline btn-sm" href="/">
              Go to the homepage
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
