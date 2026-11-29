import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { VisitBlock } from "@/components/VisitBlock";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Plan a Visit" };

export default async function VisitPage() {
  const { settings } = await getSettings();
  const v = settings.visit;
  return (
    <>
      <PageHead crumb={<Tr en="Plan a visit" tp="Kam lukim" />} title={<Tr en="Plan your visit" tp="Kam lukim mipela" />} text={v.address} />
      <VisitBlock settings={settings} />
      <section className="blk alt" id="getting-here">
        <div className="wrap split">
          <div className="prose">
            <h2 style={{ marginBottom: "1rem" }}>
              <Tr en="Getting here" tp="Rot bilong kam" />
            </h2>
            <p>{v.gettingHere}</p>
          </div>
          <div>
            <h2 style={{ marginBottom: "1rem" }}>Groups &amp; accessibility</h2>
            <ul className="list">
              <li>
                <span>School and group visits</span>
                <span>
                  <Link href="/learn#book">Book a visit</Link>
                </span>
              </li>
              <li>
                <span>Access for visitors with disabilities</span>
                <span>
                  <Link href="/accessibility">Accessibility</Link>
                </span>
              </li>
              <li>
                <span>Phone</span>
                <span>
                  <a href={`tel:${v.phone.replace(/\s/g, "")}`}>{v.phone}</a>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
