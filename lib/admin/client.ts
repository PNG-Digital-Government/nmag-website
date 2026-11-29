"use client";

import { fetchAuthSession } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

/*
 * The Admin Panel's data client (signed-in staff, Cognito user pool auth).
 * The generic screens work across models by name, so this exposes a small,
 * loosely typed view of the generated model API.
 */

let typed: ReturnType<typeof generateClient<Schema>> | null = null;
export const adminClient = () => (typed ??= generateClient<Schema>({ authMode: "userPool" }));

export type Row = Record<string, unknown> & { id: string };

interface Result<T> {
  data: T | null;
  errors?: { message: string }[];
  nextToken?: string | null;
}

export interface ModelApi {
  list(opts?: { limit?: number; nextToken?: string | null }): Promise<Result<Row[]>>;
  get(key: { id: string }): Promise<Result<Row>>;
  create(input: Record<string, unknown>): Promise<Result<Row>>;
  update(input: Record<string, unknown>): Promise<Result<Row>>;
  delete(key: { id: string }): Promise<Result<Row>>;
}

export function model(name: string): ModelApi {
  const models = adminClient().models as unknown as Record<string, ModelApi>;
  const api = models[name];
  if (!api) throw new Error(`Unknown model ${name}`);
  return api;
}

/** Throws the first API error, so screens can show it. */
export function check<T>(res: Result<T>, what: string): T | null {
  if (res.errors?.length) throw new Error(`${what}: ${res.errors[0].message}`);
  return res.data;
}

export async function listAll(name: string): Promise<Row[]> {
  const rows: Row[] = [];
  let nextToken: string | null = null;
  do {
    const res: Result<Row[]> = await model(name).list({ limit: 500, nextToken });
    rows.push(...(check(res, `Loading ${name}`) ?? []).filter(Boolean));
    nextToken = res.nextToken ?? null;
  } while (nextToken);
  return rows;
}

export async function whoAmI(): Promise<{ email: string; groups: string[]; idToken: string | null }> {
  const s = await fetchAuthSession();
  const payload = s.tokens?.idToken?.payload ?? {};
  const raw = payload["cognito:groups"];
  return {
    email: String(payload.email ?? ""),
    groups: Array.isArray(raw) ? raw.map(String) : [],
    idToken: s.tokens?.idToken?.toString() ?? null,
  };
}

/** Activity log entry (kept a year). Never blocks the action it records. */
export async function audit(action: string, entry: { modelName?: string; itemId?: string; label?: string; details?: string }) {
  try {
    const { email } = await whoAmI();
    await model("AuditEvent").create({
      action,
      ...entry,
      actor: email || "unknown",
      expiresAt: Math.floor(Date.now() / 1000) + 365 * 86_400,
    });
  } catch (err) {
    console.warn("Couldn't write to the activity log", err);
  }
}

/** Asks the server to refresh the public pages now rather than within 5 minutes. */
export async function refreshSite() {
  try {
    const { idToken } = await whoAmI();
    if (!idToken) return;
    await fetch("/api/revalidate", { method: "POST", headers: { authorization: `Bearer ${idToken}` } });
  } catch {
    // Pages still refresh within 5 minutes.
  }
}

/** Fields Amplify maintains itself; never sent back on create/update. */
export const SYSTEM_KEYS = ["createdAt", "updatedAt", "__typename", "owner"];

export function stripSystem(row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(row).filter(([k]) => !SYSTEM_KEYS.includes(k)));
}
