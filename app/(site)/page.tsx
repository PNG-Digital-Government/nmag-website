import Image from "next/image";
import type { ReactNode } from "react";
import { CollectionCard, Empty, ExhibitionCard, NewsCard, SecHead } from "@/components/cards";
import { HeroSlider } from "@/components/HeroSlider";
import { Tr } from "@/components/Lang";
import { VisitBlock } from "@/components/VisitBlock";
import { getCollections, getExhibitions, getHeroSlides, getNews, getSettings } from "@/lib/data";
import type { CollectionArea, Exhibition, HomeSectionId, NewsPost, SiteSettings } from "@/lib/types";

interface HomeData {
  settings: SiteSettings;
  exhibitions: Exhibition[];
  collections: CollectionArea[];
  news: NewsPost[];
}

/** Homepage sections. Admins turn each on or off and set the order (Admin → Homepage). */
const SECTIONS: Record<HomeSectionId, (d: HomeData, alt: boolean) => ReactNode> = {
  kpis: ({ settings }, alt) => (
    <section className={`blk${alt ? " alt" : ""}`} key="kpis" aria-label="Key facts">
      <div className="wrap">
        <div className="kpis">
          {settings.keyFacts.map((k, i) => (
            <div className="kpi" key={i}>
              <div className="n">{k.n}</div>
              <div className="l">{k.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  ),

  welcome: ({ settings }, alt) => {
    const w = settings.welcome;
    return (
      <section className={`blk${alt ? " alt" : ""}`} key="welcome" aria-label="Director's welcome">
        <div className="wrap welcome">
          {settings.welcomeImageUrl ? (
            <div className="portrait hasimg">
              <Image src={settings.welcomeImageUrl} alt={w.imageAlt || w.name} fill sizes="190px" style={{ objectFit: "cover", objectPosition: "center 25%" }} />
            </div>
          ) : (
            <div className="portrait" aria-hidden="true">
              {w.initials}
            </div>
          )}
          <div>
            <div className="eyebrow">
              <Tr en="Welcome" tp="Welkam" />
            </div>
            <blockquote>
              <p>{w.text}</p>
            </blockquote>
            <cite>
              <b>{w.name}</b>
              <br />
              {w.role}
            </cite>
          </div>
        </div>
      </section>
    );
  },

  exhibitions: ({ exhibitions }, alt) => {
    const current = exhibitions.filter((e) => e.status !== "Past").slice(0, 3);
    return (
      <section className={`blk${alt ? " alt" : ""}`} key="exhibitions">
        <div className="wrap">
          <SecHead
            eyebrow={<Tr en="Exhibitions" tp="Soim" />}
            title="What's on"
            text="Current and upcoming exhibitions in the Waigani galleries."
            link={{ href: "/exhibitions", label: <Tr en="See all" tp="Lukim olgeta" /> }}
          />
          {current.length ? (
            <div className="grid">
              {current.map((e) => (
                <ExhibitionCard key={e.id} e={e} />
              ))}
            </div>
          ) : (
            <Empty>New exhibitions will be announced here soon.</Empty>
          )}
        </div>
      </section>
    );
  },

  collections: ({ collections }, alt) => (
    <section className={`blk${alt ? " alt" : ""}`} key="collections">
      <div className="wrap">
        <SecHead
          eyebrow={<Tr en="Collections" tp="Ol samting bilong bipo" />}
          title="The national collection"
          text="Collection areas cared for by curators and conservators."
          link={{ href: "/collections", label: <Tr en="See all" tp="Lukim olgeta" /> }}
        />
        {collections.length ? (
          <div className="grid">
            {collections.slice(0, 3).map((c, i) => (
              <CollectionCard key={c.id} c={c} i={i} />
            ))}
          </div>
        ) : (
          <Empty>Collection areas will be listed here soon.</Empty>
        )}
      </div>
    </section>
  ),

  visit: ({ settings }, alt) => <VisitBlock key="visit" settings={settings} alt={alt} />,

  news: ({ news }, alt) => (
    <section className={`blk${alt ? " alt" : ""}`} key="news">
      <div className="wrap">
        <SecHead
          eyebrow={<Tr en="News" tp="Nius" />}
          title="Latest from the museum"
          link={{ href: "/news", label: <Tr en="See all" tp="Lukim olgeta" /> }}
        />
        {news.length ? (
          <div className="grid">
            {news.slice(0, 3).map((n, i) => (
              <NewsCard key={n.id} n={n} i={i} />
            ))}
          </div>
        ) : (
          <Empty>No news yet.</Empty>
        )}
      </div>
    </section>
  ),
};

export default async function HomePage() {
  const [{ settings }, heroSlides, exhibitions, collections, news] = await Promise.all([
    getSettings(),
    getHeroSlides(),
    getExhibitions(),
    getCollections(),
    getNews(),
  ]);
  const data: HomeData = { settings, exhibitions, collections, news };
  const shown = settings.sections.filter((s) => s.on && SECTIONS[s.id]);
  return (
    <>
      <HeroSlider slides={heroSlides} />
      {/* Sections alternate between sand and sunk backgrounds, whatever order they're in. */}
      {shown.map((s, i) => SECTIONS[s.id](data, i % 2 === 1))}
    </>
  );
}
