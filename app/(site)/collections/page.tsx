import type { Metadata } from "next";
import { PageHead } from "@/components/cards";
import { CollectionList } from "@/components/Filters";
import { Tr } from "@/components/Lang";
import { getCollections } from "@/lib/data";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <>
      <PageHead crumb={<Tr en="Collections" tp="Ol samting bilong bipo" />} title={<Tr en="Collections" tp="Ol samting bilong bipo" />} text="Search the collection areas held by the museum." />
      <section className="blk">
        <div className="wrap">
          <CollectionList items={collections} />
        </div>
      </section>
    </>
  );
}
