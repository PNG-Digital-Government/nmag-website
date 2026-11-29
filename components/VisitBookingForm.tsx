"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { submitVisitRequest, validateVisit, type VisitInput } from "@/lib/data/forms";

const GROUP_TYPES = ["School", "University", "Community group", "Tour group", "Other"];

type Errors = Partial<Record<keyof VisitInput, string>>;

function dateIn(days: number) {
  const d = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Port_Moresby" }).format(d);
}

/** School and group visit booking (GPHA's appointment request, for a museum). */
export function VisitBookingForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [result, setResult] = useState<{ reference: string; mock: boolean } | null>(null);
  const [failure, setFailure] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const input: VisitInput = {
      organisation: s("organisation"),
      contactName: s("contactName"),
      phone: s("phone"),
      email: s("email"),
      groupType: s("groupType") || GROUP_TYPES[0],
      groupSize: Number(s("groupSize")),
      gradeLevel: s("gradeLevel"),
      preferredDate: s("preferredDate"),
      preferredTime: s("preferredTime") || undefined,
      interests: s("interests"),
    };
    const found = validateVisit(input);
    setErrors(found);
    if (Object.keys(found).length) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setState("sending");
    try {
      setResult(await submitVisitRequest(input));
      setState("sent");
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Your booking couldn't be sent.");
      setState("failed");
    }
  }

  if (state === "sent" && result) {
    return (
      <div className="notice" role="status">
        <h3>Booking request received</h3>
        <p>Your reference number is</p>
        <p className="ref">{result.reference}</p>
        <p>
          Keep it to <Link href={`/track?ref=${result.reference}`}>check your booking</Link>. Our education team will confirm a date and
          time by phone or email. This is a request, not yet a confirmed visit.
        </p>
        {result.mock && <p><small>Mock mode: nothing was actually sent. Try tracking SV-DEMO42.</small></p>}
      </div>
    );
  }

  const field = (name: keyof VisitInput) => ({
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-err` : undefined,
  });
  const err = (name: keyof VisitInput) =>
    errors[name] ? (
      <span className="err" id={`${name}-err`}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <label>
        School or group name
        <input {...field("organisation")} required maxLength={200} autoComplete="organization" />
        {err("organisation")}
      </label>
      <div className="row2">
        <label>
          Type of group
          <select name="groupType">
            {GROUP_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Number of people
          <input {...field("groupSize")} type="number" min={1} max={200} required inputMode="numeric" />
          {err("groupSize")}
        </label>
      </div>
      <label>
        Grade or level (optional)
        <input {...field("gradeLevel")} maxLength={80} placeholder="e.g. Grade 8" />
      </label>
      <div className="row2">
        <label>
          Preferred date
          <input {...field("preferredDate")} type="date" required min={dateIn(3)} max={dateIn(180)} />
          {err("preferredDate")}
        </label>
        <label>
          Time of day
          <select name="preferredTime">
            <option value="">No preference</option>
            <option>Morning</option>
            <option>Afternoon</option>
          </select>
        </label>
      </div>
      <label>
        Your name
        <input {...field("contactName")} required maxLength={120} autoComplete="name" />
        {err("contactName")}
      </label>
      <div className="row2">
        <label>
          Phone
          <input {...field("phone")} type="tel" required maxLength={40} autoComplete="tel" />
          {err("phone")}
        </label>
        <label>
          Email (optional)
          <input {...field("email")} type="email" maxLength={200} autoComplete="email" />
          {err("email")}
        </label>
      </div>
      <label>
        What would you like to see or learn? (optional)
        <textarea {...field("interests")} rows={4} maxLength={2000} />
      </label>
      {state === "failed" && (
        <p className="err" role="alert">
          {failure}
        </p>
      )}
      <button className="btn btn-primary" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Request a booking"}
      </button>
      <small style={{ color: "var(--muted)" }}>
        Please book at least two weeks ahead. Already booked? <Link href="/track">Check your booking</Link>.
      </small>
    </form>
  );
}
