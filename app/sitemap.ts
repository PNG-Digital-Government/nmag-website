import type { MetadataRoute } from "next";
import { getExhibitions, getNews } from "@/lib/data";

// Refreshes with the rest of the site (every 5 minutes at most).
export const revalidate = 300;

const base = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const pages = ["", "/visit", "/exhibitions", "/collections", "/learn", "/news", "/about", "/contact", "/privacy", "/disclaimer", "/copyright", "/accessibility"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [exhibitions, news] = await Promise.all([getExhibitions().catch(() => []), getNews().catch(() => [])]);
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    ...exhibitions.map((e) => ({ url: `${base}/exhibitions/${e.slug}` })),
    ...news.map((n) => ({ url: `${base}/news/${n.slug}`, lastModified: n.date })),
  ];
}
