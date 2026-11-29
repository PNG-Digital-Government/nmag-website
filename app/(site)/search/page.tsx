import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { searchSite } from "@/lib/data";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 100);
  const hits = await searchSite(q);
  const has = q.trim().length > 0;

  return (
    <>
      <PageHead
        crumb={<Tr en="Search" tp="Painim" />}
        title={has ? `Results for “${q.trim()}”` : "Search"}
        text={has ? `${hits.length} result${hits.length === 1 ? "" : "s"}` : "Search exhibitions, collections, news and learning."}
      />
      <section className="blk">
        <div className="wrap">
          <form className="filters" action="/search" role="search">
            <input type="search" name="q" defaultValue={q} placeholder="Search the site" aria-label="Search the site" />
            <button className="btn btn-primary btn-sm" type="submit">
              <Tr en="Search" tp="Painim" />
            </button>
          </form>
          {has && !hits.length && <Empty>Nothing matched. Try a different word, or browse the Exhibitions and Collections pages.</Empty>}
          <ul className="results">
            {hits.map((h, i) => (
              <li key={i}>
                <span className="eyebrow">{h.kind}</span>
                <Link href={h.href}>
                  <h3>{h.title}</h3>
                </Link>
                <p>{h.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
