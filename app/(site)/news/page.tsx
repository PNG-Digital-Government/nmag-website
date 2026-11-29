import type { Metadata } from "next";
import { Empty, NewsCard, PageHead } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { getNews } from "@/lib/data";

export const metadata: Metadata = { title: "News" };

export default async function NewsPage() {
  const news = await getNews();
  return (
    <>
      <PageHead crumb={<Tr en="News" tp="Nius" />} title={<Tr en="News" tp="Nius" />} text="Announcements, stories from the collection and events." />
      <section className="blk">
        <div className="wrap">
          {news.length ? (
            <div className="grid">
              {news.map((n, i) => (
                <NewsCard key={n.id} n={n} i={i} />
              ))}
            </div>
          ) : (
            <Empty>No news yet. Check back soon.</Empty>
          )}
        </div>
      </section>
    </>
  );
}
