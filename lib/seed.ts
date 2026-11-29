import type {
  CollectionArea,
  CoreValue,
  DesignSettings,
  Exhibition,
  HeroSlide,
  LearningItem,
  NewsPost,
  PageSettings,
} from "./types";

/**
 * Sample content, carried over from the approved demo.
 *
 * Used three ways:
 *  - mock mode (NEXT_PUBLIC_USE_MOCK_DATA=true, or no backend yet): the site
 *    reads this directly;
 *  - an empty CMS: shown until the first settings are saved;
 *  - scripts/seed.ts: copies it into a newly deployed backend.
 *
 * Everything here still needs confirming with NMAG: hours, fees, phone and
 * email, key facts, exhibition titles, the Director's name, Tok Pisin
 * labels and the legal text.
 */

export const SEED_DESIGN: DesignSettings = {
  identity: {
    title: "National Museum & Art Gallery",
    short: "NMAG",
    tagline: "Papua New Guinea's national collection of culture, history and art",
  },
  header: {
    banner: "An official website of the Government of Papua New Guinea",
    nav: [
      { id: "home", label: "Home", tp: "Hom", on: true },
      { id: "about", label: "About", tp: "Long Mipela", on: true },
      { id: "exhibitions", label: "Exhibitions", tp: "Soim", on: true },
      { id: "collections", label: "Collections", tp: "Ol Samting Bilong Bipo", on: true },
      { id: "visit", label: "Plan a Visit", tp: "Kam Lukim", on: true },
      { id: "learn", label: "Learning", tp: "Skul", on: true },
      { id: "news", label: "News", tp: "Nius", on: true },
      { id: "contact", label: "Contact", tp: "Toktok", on: true },
    ],
  },
  footer: {
    about: "The National Museum & Art Gallery is the custodian of Papua New Guinea's cultural, natural and artistic heritage.",
    copy: "© 2026 National Museum & Art Gallery, Papua New Guinea",
  },
  siteMode: {
    value: "live",
    back: "Today, 2:00 pm",
    title: "We're rehanging the website",
    msg: "Our website is closed for scheduled maintenance while we make improvements. The galleries at Waigani are open as usual.",
    tp: "Mipela i wok long stretim websait. Haus tumbuna i op olsem oltaim.",
    launch: "",
    soonTitle: "Our new website opens soon",
    soonMsg: "The National Museum & Art Gallery is launching a new website. The galleries at Waigani are open as usual.",
    soonTp: "Nupela websait bilong mipela bai op klostu.",
  },
};

export const SEED_PAGES: PageSettings = {
  welcome: {
    name: "Office of the Director",
    role: "Director, National Museum & Art Gallery",
    initials: "NM",
    text: "The National Museum & Art Gallery holds objects made by people from every province of Papua New Guinea. Our job is to look after them, to study them with the communities they belong to, and to make sure every Papua New Guinean can see them. Welcome to your museum.",
  },
  keyFacts: [
    { n: "1954", l: "Founded as a national collection" },
    { n: "22", l: "Provinces represented" },
    { n: "8", l: "Galleries open to the public" },
    { n: "1977", l: "Waigani building opened" },
  ],
  sections: [
    { id: "kpis", label: "Key facts", on: true },
    { id: "welcome", label: "Director's welcome", on: true },
    { id: "exhibitions", label: "Exhibitions", on: true },
    { id: "collections", label: "Collections", on: true },
    { id: "visit", label: "Visit info", on: true },
    { id: "news", label: "News", on: true },
  ],
  visit: {
    address: "Independence Drive, Waigani, National Capital District",
    phone: "+675 000 0000",
    email: "info@museum.gov.pg",
    hours: [
      ["Monday – Friday", "8:30 am – 3:30 pm"],
      ["Saturday", "9:00 am – 3:00 pm"],
      ["Sunday & public holidays", "Closed"],
    ],
    fees: [
      ["PNG citizens", "Free"],
      ["School groups (booked)", "Free"],
      ["International visitors", "K10"],
    ],
    gettingHere:
      "The museum is on Independence Drive in Waigani, next to Parliament House. PMVs on the Waigani routes stop nearby, and there is free parking for cars and school buses at the front entrance.",
  },
  about: {
    title: "About the National Museum & Art Gallery",
    intro: "Custodian of Papua New Guinea's cultural, natural and artistic heritage.",
    mandate: [
      "The museum collects, conserves, researches and exhibits material that records the history and cultures of Papua New Guinea.",
      "It works with provinces and communities to protect sites and objects of national importance, and to return cultural material to the people it belongs to.",
    ],
    valuesTitle: "What we value",
  },
  legal: {
    privacy: {
      title: "Privacy",
      body: [
        "We collect only the information you give us through this website: your name and contact details when you send a message or book a visit.",
        "We use it to reply to you and to arrange your visit. We do not sell it or share it with anyone outside the museum, except where the law requires us to.",
        "To ask what we hold about you, or to have it corrected or removed, contact us using the details on the Contact page.",
      ],
    },
    disclaimer: {
      title: "Disclaimer",
      body: [
        "We work to keep the information on this website accurate and up to date, but opening hours, fees and exhibitions can change at short notice.",
        "Please check with the museum before travelling a long way, especially for school groups.",
      ],
    },
    copyright: {
      title: "Copyright",
      body: [
        "Text and pictures on this website belong to the National Museum & Art Gallery or are used with permission.",
        "Images of objects in the national collection may show cultural knowledge that belongs to the communities who made them. Please ask before reusing them.",
      ],
    },
    accessibility: {
      title: "Accessibility",
      body: [
        "This website is designed to work with keyboards and screen readers, to respect reduced-motion settings, and to be readable on small screens.",
        "The galleries at Waigani have step-free access to the ground floor. Ask at the front desk for help reaching the upper galleries.",
        "If something on this website doesn't work for you, please tell us through the Contact page.",
      ],
    },
  },
  widgets: {
    announce: true,
    announceText: "Galleries 3 and 4 are closed for re-installation. All other galleries are open as usual.",
    backToTop: true,
    chat: true,
  },
  chat: {
    title: "Museum helper (automated)",
    greeting: "Hello! What would you like to know?",
    items: [
      { label: "Opening hours", icon: "clock", src: "hours", answer: "" },
      { label: "Entry fees", icon: "ticket", src: "fees", answer: "" },
      { label: "School visits", icon: "cap", src: "text", answer: "School groups are free when booked. Use the booking form on the Learning page." },
      { label: "Getting here", icon: "pin", src: "text", answer: "Independence Drive, Waigani, next to Parliament House. Free parking at the front." },
    ],
  },
};

export const SEED_HERO: HeroSlide[] = [
  { id: "s1", tag: "Now showing", title: "Voices of the <em>Sepik</em>", text: "Carved spirit boards, orators' stools and garamut drums from river villages, shown together for the first time in a generation.", cta: "See the exhibition", ctaLink: "/exhibitions/voices-of-the-sepik" },
  { id: "s2", tag: "Repatriation", title: "Objects coming <em>home</em>", text: "Follow the return of cultural material from overseas institutions to the communities and the national collection.", cta: "Read the story", ctaLink: "/news" },
  { id: "s3", tag: "Free entry for schools", title: "Bring your class to <em>Waigani</em>", text: "Guided tours, handling sessions and teaching packs matched to the PNG curriculum.", cta: "Book a school visit", ctaLink: "/learn#book" },
];

export const SEED_EXHIBITIONS: Exhibition[] = [
  {
    id: "e1", slug: "voices-of-the-sepik", title: "Voices of the Sepik", region: "East Sepik", status: "On now", dates: "Until 28 Feb 2027", gallery: "Gallery 1",
    summary: "Spirit boards, orators' stools and garamut drums from the middle Sepik River.", pattern: 0,
    body: [
      "Along the middle Sepik River, carved objects speak for the clans that made them. Orators' stools were struck during debate in the men's house; spirit boards held the presence of ancestors; garamut drums carried messages between villages.",
      "This exhibition brings these objects together for the first time in a generation, alongside recordings made with carvers and elders in the villages they come from.",
    ],
  },
  {
    id: "e2", slug: "bilas-body-adornment", title: "Bilas: Body Adornment", region: "Highlands", status: "On now", dates: "Until 15 Dec 2026", gallery: "Gallery 2",
    summary: "Shell, feather and pig-tusk adornment worn at sing-sings, with the stories of who made them.", pattern: 1,
    body: ["Bilas is what people wear to be seen: kina shell, bird of paradise plumes, pig tusks and paint. This exhibition shows how bilas is made, traded and passed on, and what it says about the person who wears it."],
  },
  {
    id: "e3", slug: "lakatoi-voyages-of-the-hiri", title: "Lakatoi: Voyages of the Hiri", region: "Central", status: "Opening soon", dates: "From 16 Sep 2027", gallery: "Main Hall",
    summary: "The Motu trading voyages between Port Moresby and the Gulf, told through canoe parts and pots.", pattern: 3,
    body: ["Each year Motu traders sailed lakatoi, multi-hulled canoes with crab-claw sails, west to the Gulf to trade clay pots for sago. The exhibition follows one voyage from building the canoe to the return home."],
  },
  {
    id: "e4", slug: "masks-of-new-ireland", title: "Masks of New Ireland", region: "New Ireland", status: "On now", dates: "Permanent", gallery: "Gallery 5",
    summary: "Malagan carvings made for memorial ceremonies, and what they meant to the clans that made them.", pattern: 2,
    body: ["Malagan carvings are made to honour the dead and to pass rights from one generation to the next. Many were made to be seen only once; the ones in the national collection were given or acquired with the agreement of their owners."],
  },
  {
    id: "e5", slug: "contemporary-png-painting", title: "Contemporary PNG Painting", region: "National", status: "Past", dates: "Closed Aug 2026", gallery: "Art Gallery",
    summary: "Canvas works by PNG painters from the 1970s to today.", pattern: 4,
    body: ["A survey of painting in Papua New Guinea from the first art school graduates of the 1970s to artists working today."],
  },
  {
    id: "e6", slug: "war-in-the-pacific", title: "War in the Pacific 1942–45", region: "Oro & Morobe", status: "On now", dates: "Permanent", gallery: "Gallery 7",
    summary: "Objects and oral histories from the Kokoda Track and the north coast campaigns.", pattern: 5,
    body: ["The Pacific War was fought through Papua New Guinean villages and gardens. This gallery tells it through the people who lived it, including carriers, police and families who sheltered soldiers."],
  },
];

export const SEED_COLLECTIONS: CollectionArea[] = [
  { id: "c1", name: "Ethnography", note: "Largest collection", type: "Cultural", text: "Carvings, masks, shields, string bags, pottery and canoes from all provinces." },
  { id: "c2", name: "Archaeology", note: "Sites across PNG", type: "Science", text: "Stone tools, Lapita pottery and material from excavations including Kuk Early Agricultural Site." },
  { id: "c3", name: "Natural History", note: "Reference collection", type: "Science", text: "Birds, insects, reptiles and plant specimens used by researchers." },
  { id: "c4", name: "Modern History", note: "Colonial to Independence", type: "History", text: "War relics, documents and objects from the colonial era to 1975 and after." },
  { id: "c5", name: "Contemporary Art", note: "National art collection", type: "Art", text: "Paintings, prints and sculpture by Papua New Guinean artists." },
  { id: "c6", name: "Photographs & Film", note: "Archive", type: "History", text: "Field photographs, film and sound recordings of cultural practice." },
];

export const SEED_LEARNING: LearningItem[] = [
  { id: "l1", title: "Guided school tours", text: "Grades 3–12, 60 minutes, booked two weeks ahead." },
  { id: "l2", title: "Object handling", text: "Students handle replica objects with a curator." },
  { id: "l3", title: "Teacher packs", text: "Lesson plans that use the collection, matched to the PNG curriculum." },
];

export const SEED_NEWS: NewsPost[] = [
  {
    id: "n1", slug: "sepik-spirit-boards-return", title: "Sepik spirit boards return after conservation", date: "2026-10-14", category: "Collections", author: "NMAG Communications",
    excerpt: "Twelve boards are back on display after six months of conservation work.", tags: ["Sepik", "Conservation"],
    body: [
      "Twelve spirit boards from the middle Sepik are back on display in Gallery 1 after six months in the conservation lab.",
      "Conservators cleaned the boards, treated insect damage and repaired old cracks using methods that can be reversed later if needed.",
    ],
  },
  {
    id: "n2", slug: "school-holiday-programme", title: "School holiday programme announced", date: "2026-10-02", category: "Learning", author: "Education team",
    excerpt: "Weaving, drawing and storytelling sessions run every weekday morning in December.", tags: ["Learning", "Holidays"],
    body: ["Children aged 6 to 14 can join weaving, drawing and storytelling sessions every weekday morning in December. Sessions are free; places are limited."],
  },
  {
    id: "n3", slug: "call-for-contemporary-artists", title: "Call for contemporary artists", date: "2026-09-19", category: "Art Gallery", author: "Art Gallery",
    excerpt: "Expressions of interest are open for the 2027 national contemporary art show.", tags: ["Art"],
    body: ["Papua New Guinean artists working in any medium are invited to send an expression of interest for the 2027 national contemporary art show."],
  },
];

export const SEED_VALUES: CoreValue[] = [
  { id: "v1", title: "Kastom", text: "Respect for custom owners" },
  { id: "v2", title: "Conservation", text: "Care for the collection" },
  { id: "v3", title: "Access", text: "Open to every citizen" },
  { id: "v4", title: "Research", text: "Knowledge shared" },
];
