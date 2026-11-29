import type { Metadata } from "next";
import { PageHead } from "@/components/cards";
import { Tr } from "@/components/Lang";
import { getSettings, getValues } from "@/lib/data";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const [{ settings }, values] = await Promise.all([getSettings(), getValues()]);
  const a = settings.about;
  return (
    <>
      <PageHead crumb={<Tr en="About" tp="Long mipela" />} title={a.title} text={a.intro} />
      <section className="blk">
        <div className="wrap split">
          <div className="prose">
            <h2 style={{ marginBottom: "1rem" }}>Our mandate</h2>
            {a.mandate.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div>
            <h2 style={{ marginBottom: "1rem" }}>{a.valuesTitle}</h2>
            {values.length ? (
              <ul className="list">
                {values.map((v) => (
                  <li key={v.id}>
                    <span>{v.text}</span>
                    <span>{v.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "var(--muted)" }}>Coming soon.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
