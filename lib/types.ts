/**
 * Content shapes used by the public site. lib/data/* maps backend rows (or,
 * in mock mode, the sample content in lib/seed.ts) into these.
 */

export type Pair = [string, string];

export interface NavItem {
  id: string; // route: "home" -> "/", otherwise "/<id>"
  label: string;
  tp: string; // Tok Pisin label
  on: boolean;
}

export type HomeSectionId = "kpis" | "welcome" | "exhibitions" | "collections" | "visit" | "news";
export type ChatIcon = "clock" | "ticket" | "cap" | "pin" | "phone" | "info" | "camera";

export interface ChatItem {
  label: string;
  icon: ChatIcon;
  src: "text" | "hours" | "fees"; // where the answer comes from
  answer: string;
  note?: string;
}

export type LegalPageId = "privacy" | "disclaimer" | "copyright" | "accessibility";

/** Admin-only design settings (SiteSettings row). */
export interface DesignSettings {
  identity: { title: string; short: string; tagline: string };
  header: { banner: string; nav: NavItem[] };
  footer: { about: string; copy: string };
  siteMode: {
    value: "live" | "maintenance" | "soon";
    back: string;
    title: string;
    msg: string;
    tp: string;
    launch: string; // ISO date-time for the Coming Soon countdown
    soonTitle: string;
    soonMsg: string;
    soonTp: string;
  };
}

/** Page settings editors can change (PageSettings row). */
export interface PageSettings {
  welcome: { name: string; role: string; initials: string; text: string; imagePath?: string; imageAlt?: string };
  keyFacts: { n: string; l: string }[];
  sections: { id: HomeSectionId; label: string; on: boolean }[];
  visit: { address: string; phone: string; email: string; hours: Pair[]; fees: Pair[]; gettingHere: string };
  about: { title: string; intro: string; mandate: string[]; valuesTitle: string };
  legal: Record<LegalPageId, { title: string; body: string[] }>;
  widgets: { announce: boolean; announceText: string; backToTop: boolean; chat: boolean };
  chat: { title: string; greeting: string; items: ChatItem[] };
}

export type SiteSettings = DesignSettings & PageSettings & { welcomeImageUrl?: string | null };

interface WithImage {
  imagePath?: string | null;
  imageAlt?: string | null;
  /** Viewable URL for imagePath (filled in by lib/data). */
  imageUrl?: string | null;
}

export interface HeroSlide extends WithImage {
  id: string;
  tag: string;
  title: string;
  text: string;
  cta: string;
  ctaLink: string;
}

export type ExhibitionStatus = "On now" | "Opening soon" | "Past";

export interface Exhibition extends WithImage {
  id: string;
  slug: string;
  title: string;
  region: string;
  status: ExhibitionStatus;
  dates: string;
  gallery: string;
  summary: string;
  body: string[];
  pattern: number;
}

export interface CollectionArea extends WithImage {
  id: string;
  name: string;
  type: string;
  note: string;
  text: string;
}

export interface LearningItem extends WithImage {
  id: string;
  title: string;
  text: string;
}

export interface NewsPost extends WithImage {
  id: string;
  slug: string;
  title: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  category: string;
  author: string;
  excerpt: string;
  body: string[];
  tags: string[];
}

export interface CoreValue {
  id: string;
  title: string;
  text: string;
}

export interface SearchHit {
  kind: "Exhibition" | "Collection" | "News" | "Learning";
  title: string;
  text: string;
  href: string;
}
