import type { SearchHit } from "@/lib/types";
import { getCollections } from "./collections";
import { getExhibitions } from "./exhibitions";
import { getLearning } from "./learning";
import { getNews } from "./news";

/** Simple site search across exhibitions, collections, news and learning. */
export async function searchSite(q: string): Promise<SearchHit[]> {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  const [exhibitions, collections, news, learning] = await Promise.all([getExhibitions(), getCollections(), getNews(), getLearning()]);
  const all: (SearchHit & { extra: string })[] = [
    ...exhibitions.map((e) => ({ kind: "Exhibition" as const, title: e.title, text: e.summary, href: `/exhibitions/${e.slug}`, extra: `${e.region} ${e.body.join(" ")}` })),
    ...collections.map((c) => ({ kind: "Collection" as const, title: c.name, text: c.text, href: "/collections", extra: `${c.type} ${c.note}` })),
    ...news.map((n) => ({ kind: "News" as const, title: n.title, text: n.excerpt, href: `/news/${n.slug}`, extra: `${n.category} ${n.tags.join(" ")} ${n.body.join(" ")}` })),
    ...learning.map((l) => ({ kind: "Learning" as const, title: l.title, text: l.text, href: "/learn", extra: "" })),
  ];
  const words = query.split(/\s+/);
  return all
    .filter((h) => {
      const hay = `${h.title} ${h.text} ${h.extra}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .map(({ extra: _x, ...h }) => h);
}
