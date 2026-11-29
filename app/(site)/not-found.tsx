import Link from "next/link";
import { PageHead } from "@/components/cards";

export default function NotFound() {
  return (
    <>
      <PageHead crumb="Not found" title="We couldn't find that page" text="It may have moved, or the exhibition or article may no longer be online." />
      <section className="blk">
        <div className="wrap" style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
          <Link className="btn btn-primary" href="/">
            Homepage
          </Link>
          <Link className="btn btn-outline" href="/exhibitions">
            Exhibitions
          </Link>
          <Link className="btn btn-outline" href="/news">
            News
          </Link>
        </div>
      </section>
    </>
  );
}
