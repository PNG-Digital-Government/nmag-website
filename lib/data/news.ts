import { cache } from "react";
import { mediaUrl } from "@/lib/amplify-config";
import { SEED_NEWS } from "@/lib/seed";
import type { NewsPost } from "@/lib/types";
import { listAll, parseJson, pngToday, serverClient } from "./core";
import { getSettings } from "./settings";

interface Loaded extends NewsPost {
  status: string;
  expiresAt: string | null;
}

const loadAll = cache(async (): Promise<Loaded[]> => {
  const { sample } = await getSettings();
  if (sample || !serverClient) return SEED_NEWS.map((n) => ({ ...n, status: "published", expiresAt: null }));
  const client = serverClient;
  const rows = await listAll((ctx, nextToken) => client.models.NewsArticle.list(ctx, { authMode: "apiKey", limit: 500, nextToken }));
  return rows
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      date: r.date,
      category: r.category ?? "",
      author: r.author ?? "",
      excerpt: r.excerpt,
      body: parseJson<string[]>(r.body, []),
      tags: (r.tags ?? []).filter((t): t is string => Boolean(t)),
      imagePath: r.imagePath,
      imageAlt: r.imageAlt,
      imageUrl: mediaUrl(r.imagePath),
      status: r.status ?? "published",
      expiresAt: r.expiresAt ?? null,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
});

const strip = ({ status: _s, expiresAt: _e, ...n }: Loaded): NewsPost => n;

/** Published, current news, newest first. Articles dated in the future appear on that day. */
export async function getNews(): Promise<NewsPost[]> {
  const today = pngToday();
  const all = await loadAll();
  return all.filter((n) => n.status === "published" && n.date <= today && !(n.expiresAt && n.expiresAt < today)).map(strip);
}

/** One article by its web address: published, archived or expired articles stay reachable by link; drafts don't. */
export async function getNewsBySlug(slug: string): Promise<NewsPost | null> {
  const today = pngToday();
  const all = await loadAll();
  const found = all.find((n) => n.slug === slug && (n.status === "archived" || (n.status === "published" && n.date <= today)));
  return found ? strip(found) : null;
}
