import { cache } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { SEED_EXHIBITIONS } from "@/lib/seed";
import type { Exhibition, ExhibitionStatus } from "@/lib/types";
import { byOrder, listAll, parseJson, serverClient } from "./core";
import { getSettings } from "./settings";

const PHASE_LABEL: Record<string, ExhibitionStatus> = { ON_NOW: "On now", OPENING_SOON: "Opening soon", PAST: "Past" };

/** Order used on the site: On now, then Opening soon, then Past. */
const PHASE_RANK: Record<ExhibitionStatus, number> = { "On now": 0, "Opening soon": 1, Past: 2 };

interface Loaded extends Exhibition {
  visibility: "published" | "archived" | "draft";
}

const loadAll = cache(async (): Promise<Loaded[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_EXHIBITIONS.map((e) => ({ ...e, visibility: "published" as const }));
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.Exhibition.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows.sort(byOrder).map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    region: r.region ?? "",
    status: PHASE_LABEL[r.phase ?? "ON_NOW"] ?? "On now",
    dates: r.dates ?? "",
    gallery: r.gallery ?? "",
    summary: r.summary ?? "",
    body: parseJson<string[]>(r.body, []),
    pattern: r.pattern ?? 0,
    imagePath: r.imagePath,
    imageAlt: r.imageAlt,
    imageUrl: mediaUrl(r.imagePath),
    visibility: (r.status ?? "published") as Loaded["visibility"],
  }));
});

const strip = ({ visibility: _v, ...e }: Loaded): Exhibition => e;

/** Published exhibitions: On now first, then Opening soon, then Past (keeping the CMS order within each). */
export async function getExhibitions(): Promise<Exhibition[]> {
  const all = await loadAll();
  return all
    .filter((e) => e.visibility === "published")
    .map((e, i) => ({ e, i }))
    .sort((a, b) => PHASE_RANK[a.e.status] - PHASE_RANK[b.e.status] || a.i - b.i)
    .map(({ e }) => strip(e));
}

/** A single exhibition by its web address. Archived ones are still reachable by link; drafts never are. */
export async function getExhibitionBySlug(slug: string): Promise<Exhibition | null> {
  const all = await loadAll();
  const found = all.find((e) => e.slug === slug && e.visibility !== "draft");
  return found ? strip(found) : null;
}
