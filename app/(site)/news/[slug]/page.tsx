import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tr } from "@/components/Lang";
import { getNews, getNewsBySlug } from "@/lib/data";
import { formatDate } from "@/lib/text";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    return (await getNews()).map((n) => ({ slug: n.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = await getNewsBySlug((await params).slug);
  return n ? { title: n.title, description: n.excerpt } : { title: "Article not found" };
}

export default async function NewsArticlePage({ params }: Props) {
  const n = await getNewsBySlug((await params).slug);
  if (!n) notFound();

  return (
    <>
      <div className="ph">
        <div className="wrap">
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link> / <Link href="/news"><Tr en="News" tp="Nius" /></Link> / <span aria-current="page">{n.title}</span>
          </nav>
          {n.category && (
            <div className="eyebrow" style={{ marginTop: ".6rem" }}>
              {n.category}
            </div>
          )}
          <h1>{n.title}</h1>
          <p>{n.excerpt}</p>
        </div>
      </div>
      <section className="blk">
        <div className="wrap detail">
          <article className="prose">
            {n.imageUrl && (
              <div className="figure">
                <Image src={n.imageUrl} alt={n.imageAlt ?? ""} fill sizes="(max-width: 760px) 100vw, 760px" style={{ objectFit: "cover" }} priority />
              </div>
            )}
            {n.body.length ? n.body.map((p, i) => <p key={i}>{p}</p>) : <p>{n.excerpt}</p>}
            {n.tags.length > 0 && (
              <div className="tags" aria-label="Tags">
                {n.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            )}
          </article>
          <aside aria-label="Article details">
            <dl>
              <div>
                <dt>Published</dt>
                <dd>
                  <time dateTime={n.date}>{formatDate(n.date)}</time>
                </dd>
              </div>
              {n.author && (
                <div>
                  <dt>By</dt>
                  <dd>{n.author}</dd>
                </div>
              )}
            </dl>
            <p style={{ margin: "1rem 0 0" }}>
              <Link className="btn btn-outline btn-sm" href="/news">
                All news
              </Link>
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
