import type { Metadata } from "next";
import { PageHead } from "@/components/cards";
import { ExhibitionList } from "@/components/Filters";
import { Tr } from "@/components/Lang";
import { getExhibitions } from "@/lib/data";

export const metadata: Metadata = { title: "Exhibitions" };

export default async function ExhibitionsPage() {
  const exhibitions = await getExhibitions();
  return (
    <>
      <PageHead crumb={<Tr en="Exhibitions" tp="Soim" />} title={<Tr en="Exhibitions" tp="Soim" />} text="Current, upcoming and past exhibitions." />
      <section className="blk">
        <div className="wrap">
          <ExhibitionList items={exhibitions} />
        </div>
      </section>
    </>
  );
}
