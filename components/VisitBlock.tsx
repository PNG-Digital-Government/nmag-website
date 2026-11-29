import type { SiteSettings } from "@/lib/types";
import { PairList, SecHead } from "./cards";
import { Tr } from "./Lang";

/** Opening hours and entry fees side by side, plus the address. */
export function VisitBlock({ settings, alt = false }: { settings: SiteSettings; alt?: boolean }) {
  return (
    <section className={`blk${alt ? " alt" : ""}`}>
      <div className="wrap split">
        <div>
          <SecHead eyebrow={<Tr en="Plan a visit" tp="Kam lukim" />} title={<Tr en="Opening hours" tp="Taim mipela i op" />} />
          <PairList rows={settings.visit.hours} />
        </div>
        <div>
          <SecHead eyebrow={<Tr en="Entry" tp="Pe" />} title={<Tr en="Entry fees" tp="Pe bilong kam insait" />} />
          <PairList rows={settings.visit.fees} />
          <p style={{ color: "var(--muted)" }}>{settings.visit.address}</p>
        </div>
      </div>
    </section>
  );
}
