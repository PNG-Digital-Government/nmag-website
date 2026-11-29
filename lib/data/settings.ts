import { cache } from "react";
import { isMock, mediaUrl } from "@/lib/amplify-config";
import { SEED_DESIGN, SEED_PAGES } from "@/lib/seed";
import type { ChatItem, DesignSettings, PageSettings, SiteSettings } from "@/lib/types";
import { asVisitor, parseJson, serverClient } from "./core";

export interface SettingsResult {
  settings: SiteSettings;
  /** true when the site shows the built-in sample content (mock mode or an empty CMS). */
  sample: boolean;
}

function withWelcomeImage(s: DesignSettings & PageSettings): SiteSettings {
  return { ...s, welcomeImageUrl: mediaUrl(s.welcome.imagePath) };
}

const SAMPLE: SettingsResult = { settings: withWelcomeImage({ ...SEED_DESIGN, ...SEED_PAGES }), sample: true };

/**
 * Site-wide settings: the Admin-only design settings and the page settings,
 * merged over the sample defaults so a missing section never breaks a page.
 * Until either settings row exists, the whole site shows the sample content.
 */
export const getSettings = cache(async (): Promise<SettingsResult> => {
  if (isMock || !serverClient) return SAMPLE;
  const client = serverClient;

  const [designRes, pagesRes] = await Promise.all([
    asVisitor((ctx) => client.models.SiteSettings.get(ctx, { id: "singleton" }, { authMode: "apiKey" })),
    asVisitor((ctx) => client.models.PageSettings.get(ctx, { id: "singleton" }, { authMode: "apiKey" })),
  ]);
  if (designRes.errors?.length && pagesRes.errors?.length) throw new Error(designRes.errors[0].message);

  const d = designRes.data;
  const p = pagesRes.data;
  if (!d && !p) return SAMPLE;

  const dd = SEED_DESIGN;
  const pd = SEED_PAGES;
  const settings: DesignSettings & PageSettings = {
    identity: { ...dd.identity, ...parseJson(d?.identity, {}) },
    header: { ...dd.header, ...parseJson(d?.header, {}) },
    footer: { ...dd.footer, ...parseJson(d?.footer, {}) },
    siteMode: { ...dd.siteMode, ...parseJson(d?.siteMode, {}) },
    welcome: { ...pd.welcome, ...parseJson(p?.welcome, {}) },
    keyFacts: parseJson(p?.keyFacts, pd.keyFacts),
    sections: parseJson(p?.sections, pd.sections),
    visit: { ...pd.visit, ...parseJson(p?.visit, {}) },
    about: { ...pd.about, ...parseJson(p?.about, {}) },
    legal: { ...pd.legal, ...parseJson(p?.legal, {}) },
    widgets: { ...pd.widgets, ...parseJson(p?.widgets, {}) },
    chat: { ...pd.chat, ...parseJson(p?.chat, {}) },
  };
  return { settings: withWelcomeImage(settings), sample: false };
});

/** The answer text for a help chat button (hours and fees come live from Visit settings). */
export function chatAnswer(item: ChatItem, visit: PageSettings["visit"]): string {
  if (item.src === "hours") return visit.hours.map((h) => h.join(": ")).join(" · ");
  if (item.src === "fees") return visit.fees.map((f) => f.join(": ")).join(" · ");
  return item.answer;
}
