"use client";

import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { isMock } from "@/lib/amplify-config";

/*
 * Browser-side form submissions for visitors. All use the public API key:
 *  - contact messages are created directly (visitors can create, never read);
 *  - visit bookings and tracking go through the publicRequests function.
 * In mock mode nothing is sent; the forms show what would happen.
 */

let client: ReturnType<typeof generateClient<Schema>> | null = null;
const api = () => (client ??= generateClient<Schema>({ authMode: "apiKey" }));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ContactInput {
  fullName: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
}

/** Returns field errors; an empty object means the input is fine. */
export function validateContact(v: ContactInput): Partial<Record<keyof ContactInput, string>> {
  const e: Partial<Record<keyof ContactInput, string>> = {};
  if (!v.fullName.trim()) e.fullName = "Please enter your name.";
  else if (v.fullName.length > 120) e.fullName = "Your name is too long.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.phone && v.phone.length > 40) e.phone = "That phone number is too long.";
  if (!v.message.trim()) e.message = "Please write a message.";
  else if (v.message.length > 5000) e.message = "Please keep your message under 5,000 characters.";
  return e;
}

export async function sendContactMessage(v: ContactInput): Promise<{ mock: boolean }> {
  if (isMock) {
    await new Promise((r) => setTimeout(r, 400));
    return { mock: true };
  }
  const { errors } = await api().models.ContactMessage.create({
    fullName: v.fullName.trim(),
    email: v.email.trim(),
    phone: v.phone?.trim() || undefined,
    topic: v.topic,
    message: v.message.trim(),
    status: "New",
  });
  if (errors?.length) throw new Error("Your message couldn't be sent. Please try again, or email us directly.");
  return { mock: false };
}

export interface VisitInput {
  organisation: string;
  contactName: string;
  phone: string;
  email?: string;
  groupType: string;
  groupSize: number;
  gradeLevel?: string;
  preferredDate: string;
  preferredTime?: string;
  interests?: string;
}

export function validateVisit(v: VisitInput): Partial<Record<keyof VisitInput, string>> {
  const e: Partial<Record<keyof VisitInput, string>> = {};
  if (!v.organisation.trim()) e.organisation = "Please enter the school or group name.";
  if (!v.contactName.trim()) e.contactName = "Please enter your name.";
  if (!v.phone.trim()) e.phone = "Please enter a phone number.";
  if (v.email && !EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (!Number.isInteger(v.groupSize) || v.groupSize < 1 || v.groupSize > 200) e.groupSize = "Group size must be between 1 and 200.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.preferredDate)) e.preferredDate = "Please choose a date.";
  return e;
}

export async function submitVisitRequest(v: VisitInput): Promise<{ reference: string; mock: boolean }> {
  if (isMock) {
    await new Promise((r) => setTimeout(r, 400));
    return { reference: "SV-DEMO42", mock: true };
  }
  const { data, errors } = await api().mutations.submitVisitRequest({
    ...v,
    email: v.email?.trim() || undefined,
    gradeLevel: v.gradeLevel?.trim() || undefined,
    interests: v.interests?.trim() || undefined,
  });
  if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? "Your booking couldn't be sent. Please try again.");
  return { reference: data.reference, mock: false };
}

export interface TrackedRequest {
  reference: string;
  status: string;
  submittedAt: string;
  updatedAt: string;
  organisation?: string | null;
  groupSize?: number | null;
  preferredDate?: string | null;
  confirmedDate?: string | null;
  confirmedTime?: string | null;
  publicResponse?: string | null;
}

export async function trackRequest(reference: string): Promise<TrackedRequest | null> {
  if (isMock) {
    await new Promise((r) => setTimeout(r, 300));
    if (reference.trim().toUpperCase() !== "SV-DEMO42") return null;
    const now = new Date().toISOString();
    return { reference: "SV-DEMO42", status: "Requested", submittedAt: now, updatedAt: now, organisation: "Sample Primary School", groupSize: 30 };
  }
  const { data, errors } = await api().queries.trackRequest({ reference });
  if (errors?.length) throw new Error("We couldn't look that up just now. Please try again.");
  return (data as TrackedRequest | null) ?? null;
}
