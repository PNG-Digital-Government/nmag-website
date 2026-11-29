import { PageHead } from "@/components/cards";
import { getSettings } from "@/lib/data";
import type { LegalPageId } from "@/lib/types";

/** Privacy, Disclaimer, Copyright and Accessibility pages (text edited in Admin → Pages & Visit Info). */
export async function LegalPage({ id }: { id: LegalPageId }) {
  const { settings } = await getSettings();
  const page = settings.legal[id];
  return (
    <>
      <PageHead crumb={page.title} title={page.title} />
      <section className="blk">
        <div className="wrap prose">
          {page.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>
    </>
  );
}

export async function legalTitle(id: LegalPageId) {
  const { settings } = await getSettings();
  return settings.legal[id].title;
}
