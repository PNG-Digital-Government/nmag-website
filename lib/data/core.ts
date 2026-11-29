import { createServerRunner } from "@aws-amplify/adapter-nextjs";
import { generateServerClientUsingReqRes } from "@aws-amplify/adapter-nextjs/data";
import type { AmplifyServer } from "aws-amplify/adapter-core";
import type { Schema } from "@/amplify/data/resource";
import { amplifyOutputs, isMock } from "@/lib/amplify-config";

/*
 * Server-side access to the Amplify backend, for Server Components.
 *
 * Public pages read as an anonymous visitor with the API key. We use
 * runWithAmplifyServerContext with no request context (instead of
 * generateServerClientUsingCookies) on purpose: reading cookies would make
 * every page dynamic, and the blueprint wants pages that are cached and
 * refreshed at most every 5 minutes (plus straight away after an Admin save,
 * see app/api/revalidate).
 */

export type Ctx = AmplifyServer.ContextSpec;

const runner = !isMock && amplifyOutputs ? createServerRunner({ config: amplifyOutputs }) : null;

export const serverClient = !isMock && amplifyOutputs ? generateServerClientUsingReqRes<Schema>({ config: amplifyOutputs }) : null;

/** Runs an Amplify call as a public visitor (no sign-in). */
export function asVisitor<T>(operation: (ctx: Ctx) => Promise<T>): Promise<T> {
  if (!runner) throw new Error("The Amplify backend is not configured (mock mode).");
  return runner.runWithAmplifyServerContext({ nextServerContext: null, operation }) as Promise<T>;
}

interface Page<T> {
  data: T[] | null;
  nextToken?: string | null;
  errors?: { message: string }[];
}

/** Pages through a list query until every row is loaded. Throws on API errors. */
export async function listAll<T>(fetchPage: (ctx: Ctx, nextToken: string | null) => Promise<Page<T>>): Promise<T[]> {
  return asVisitor(async (ctx) => {
    const rows: T[] = [];
    let nextToken: string | null = null;
    do {
      const page: Page<T> = await fetchPage(ctx, nextToken);
      if (page.errors?.length && !page.data?.length) throw new Error(page.errors[0].message);
      rows.push(...(page.data ?? []).filter(Boolean));
      nextToken = page.nextToken ?? null;
    } while (nextToken);
    return rows;
  });
}

/** a.json() fields come back from AppSync as JSON strings. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export const byOrder = (a: { order?: number | null }, b: { order?: number | null }) => (a.order ?? 0) - (b.order ?? 0);

/** Published (or older rows with no status) are visible to visitors. */
export const isPublic = (row: { status?: string | null }) => !row.status || row.status === "published";

/** Today in Papua New Guinea, YYYY-MM-DD. */
export const pngToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Port_Moresby" }).format(new Date());
