"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { sendContactMessage, validateContact, type ContactInput } from "@/lib/data/forms";

const TOPICS = ["General enquiry", "Collection research", "Donations & repatriation", "Media", "Website feedback"];

type Errors = Partial<Record<keyof ContactInput, string>>;

/** Contact form: validates in the browser, then saves a ContactMessage (staff get an email alert). */
export function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [mock, setMock] = useState(false);
  const [failure, setFailure] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input: ContactInput = {
      fullName: String(f.get("fullName") ?? ""),
      email: String(f.get("email") ?? ""),
      phone: String(f.get("phone") ?? ""),
      topic: String(f.get("topic") ?? TOPICS[0]),
      message: String(f.get("message") ?? ""),
    };
    // Honeypot: real visitors never see or fill this field.
    if (f.get("website")) return setState("sent");
    const found = validateContact(input);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setState("sending");
    try {
      const res = await sendContactMessage(input);
      setMock(res.mock);
      setState("sent");
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Your message couldn't be sent.");
      setState("failed");
    }
  }

  if (state === "sent") {
    return (
      <div className="notice" role="status">
        <h3>Thank you, your message has been sent</h3>
        <p>We&apos;ll reply by email as soon as we can.</p>
        {mock && <p><small>Mock mode: nothing was actually sent.</small></p>}
      </div>
    );
  }

  const field = (name: keyof ContactInput) => ({
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-err` : undefined,
  });
  const err = (name: keyof ContactInput) =>
    errors[name] ? (
      <span className="err" id={`${name}-err`}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <label>
        Name
        <input {...field("fullName")} autoComplete="name" required maxLength={120} />
        {err("fullName")}
      </label>
      <div className="row2">
        <label>
          Email
          <input {...field("email")} type="email" autoComplete="email" required maxLength={200} />
          {err("email")}
        </label>
        <label>
          Phone (optional)
          <input {...field("phone")} type="tel" autoComplete="tel" maxLength={40} />
          {err("phone")}
        </label>
      </div>
      <label>
        Topic
        <select name="topic">
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Message
        <textarea {...field("message")} rows={6} required maxLength={5000} />
        {err("message")}
      </label>
      <label className="visually-hidden" aria-hidden="true">
        Leave this empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {state === "failed" && (
        <p className="err" role="alert">
          {failure}
        </p>
      )}
      <button className="btn btn-primary" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      <small style={{ color: "var(--muted)" }}>
        Booking a school or group visit? Use the <Link href="/learn#book">booking form</Link> instead. See our <Link href="/privacy">privacy notice</Link>.
      </small>
    </form>
  );
}
