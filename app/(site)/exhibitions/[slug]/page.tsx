import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pill } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { getExhibitionBySlug, getExhibitions } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

// Pre-build the published exhibitions; new ones are built on first visit.
export async function generateStaticParams() {
  try {
    return (await getExhibitions()).map((e) => ({ slug: e.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getExhibitionBySlug((await params).slug);
  return e ? { title: e.title, description: e.summary } : { title: "Exhibition not found" };
}

export default async function ExhibitionPage({ params }: Props) {
  const e = await getExhibitionBySlug((await params).slug);
  if (!e) notFound();

  return (
    <>
      <div className="ph">
        <div className="wrap">
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link> / <Link href="/exhibitions"><Tr en="Exhibitions" tp="Soim" /></Link> / <span aria-current="page">{e.title}</span>
          </nav>
          <div style={{ marginTop: ".6rem" }}>
            <Pill status={e.status} />
          </div>
          <h1>{e.title}</h1>
          <p>{e.summary}</p>
        </div>
      </div>
      <section className="blk">
        <div className="wrap detail">
          <article className="prose">
            {e.imageUrl && (
              <div className="figure">
                <Image src={e.imageUrl} alt={e.imageAlt ?? ""} fill sizes="(max-width: 760px) 100vw, 760px" style={{ objectFit: "cover" }} priority />
              </div>
            )}
            {e.body.length ? e.body.map((p, i) => <p key={i}>{p}</p>) : <p>{e.summary}</p>}
          </article>
          <aside aria-label="Exhibition details">
            <dl>
              {e.dates && (
                <div>
                  <dt>Dates</dt>
                  <dd>{e.dates}</dd>
                </div>
              )}
              {e.gallery && (
                <div>
                  <dt>Where</dt>
                  <dd>{e.gallery}</dd>
                </div>
              )}
              {e.region && (
                <div>
                  <dt>Region</dt>
                  <dd>{e.region}</dd>
                </div>
              )}
            </dl>
            <p style={{ margin: "1rem 0 0", display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
              <Link className="btn btn-primary btn-sm" href="/visit">
                <Tr en="Plan a visit" tp="Kam lukim" />
              </Link>
              <Link className="btn btn-outline btn-sm" href="/exhibitions">
                All exhibitions
              </Link>
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
