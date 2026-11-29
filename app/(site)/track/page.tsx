import type { Metadata } from "next";
import { PageHead } from "@/components/cards";
import { TrackForm } from "@/components/TrackForm";

export const metadata: Metadata = { title: "Check your booking", robots: { index: false } };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const raw = (await searchParams).ref;
  const ref = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 12);
  return (
    <>
      <PageHead crumb="Check your booking" parent={{ href: "/learn", label: "Learning" }} title="Check your booking" text="Enter the reference number you were given when you booked a school or group visit." />
      <section className="blk">
        <div className="wrap">
          <TrackForm initial={ref} />
        </div>
      </section>
    </>
  );
}
