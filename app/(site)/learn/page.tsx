import type { Metadata } from "next";
import { Empty, LearningCard, PageHead, SecHead } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { VisitBookingForm } from "@/components/VisitBookingForm";
import { getLearning } from "@/lib/data";

export const metadata: Metadata = { title: "Learning" };

export default async function LearnPage() {
  const learning = await getLearning();
  return (
    <>
      <PageHead crumb={<Tr en="Learning" tp="Skul" />} title={<Tr en="Learning & school visits" tp="Skul na lukim haus tumbuna" />} text="Guided tours, handling sessions and teaching packs." />
      <section className="blk">
        <div className="wrap">
          {learning.length ? (
            <div className="grid">
              {learning.map((l, i) => (
                <LearningCard key={l.id} l={l} i={i} />
              ))}
            </div>
          ) : (
            <Empty>Learning programmes will be listed here soon.</Empty>
          )}
        </div>
      </section>
      <section className="blk alt" id="book">
        <div className="wrap split">
          <div>
            <SecHead
              eyebrow={<Tr en="Book a visit" tp="Buk long kam" />}
              title="Book a school or group visit"
              text="School groups are free when booked. Tell us about your group and the date you'd like, and our education team will confirm by phone or email."
            />
          </div>
          <VisitBookingForm />
        </div>
      </section>
    </>
  );
}
