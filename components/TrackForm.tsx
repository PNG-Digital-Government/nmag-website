"use client";

import { useEffect, useState, type FormEvent } from "react";
import { trackRequest, type TrackedRequest } from "@/lib/data/forms";
import { formatDate } from "@/lib/text";

/** Look up a visit booking by its reference (returns public fields only). */
export function TrackForm({ initial }: { initial?: string }) {
  const [ref, setRef] = useState(initial ?? "");
  const [state, setState] = useState<"idle" | "loading" | "found" | "none" | "failed">("idle");
  const [found, setFound] = useState<TrackedRequest | null>(null);
  const [failure, setFailure] = useState("");

  async function look(reference: string) {
    if (!reference.trim()) return;
    setState("loading");
    try {
      const res = await trackRequest(reference.trim());
      setFound(res);
      setState(res ? "found" : "none");
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Something went wrong.");
      setState("failed");
    }
  }

  useEffect(() => {
    if (initial) void look(initial);
    // Runs once for a reference passed in the link (?ref=…).
  }, [initial]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void look(ref);
  }

  return (
    <>
      <form className="form" onSubmit={onSubmit} role="search">
        <label>
          Booking reference
          <input value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="SV-XXXXXX" required maxLength={12} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={state === "loading"}>
          {state === "loading" ? "Looking…" : "Check booking"}
        </button>
      </form>
      <div aria-live="polite" style={{ marginTop: "1.5rem" }}>
        {state === "none" && (
          <div className="notice warn">
            <h3>No booking found</h3>
            <p>Check the reference and try again. It looks like SV- followed by six letters and numbers.</p>
          </div>
        )}
        {state === "failed" && (
          <div className="notice bad">
            <h3>We couldn&apos;t check that</h3>
            <p>{failure}</p>
          </div>
        )}
        {state === "found" && found && (
          <div className="notice">
            <h3>
              {found.reference}: {found.status}
            </h3>
            <ul className="list">
              {found.organisation && (
                <li>
                  <span>Group</span>
                  <span>
                    {found.organisation}
                    {found.groupSize ? ` (${found.groupSize})` : ""}
                  </span>
                </li>
              )}
              {found.preferredDate && (
                <li>
                  <span>Requested date</span>
                  <span>{formatDate(found.preferredDate)}</span>
                </li>
              )}
              {found.confirmedDate && (
                <li>
                  <span>Confirmed</span>
                  <span>
                    {formatDate(found.confirmedDate)}
                    {found.confirmedTime ? `, ${found.confirmedTime}` : ""}
                  </span>
                </li>
              )}
              <li>
                <span>Last updated</span>
                <span>{new Date(found.updatedAt).toLocaleDateString("en-GB")}</span>
              </li>
            </ul>
            {found.publicResponse && <p>{found.publicResponse}</p>}
          </div>
        )}
      </div>
    </>
  );
}
