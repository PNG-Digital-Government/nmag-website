> The blueprint this build follows, kept as supplied. File references point at the stage-1 code; colours now live in `app/tokens.css`, and the §14 issues are fixed (see `DECISIONS.md`).

# NMAG website: frontend design blueprint

This describes the code as it is now in `nmag-website-main`. It's based on the approved demo (`demo/index.html`) and follows the GPHA website's layout.

## 1. Design concept: "Night & Ochre"
- **Mood:** an official government site that also feels like a museum. It uses deep clay red, antique gold, warm black and sand. The patterns draw on PNG carving and weaving.
- **Light mode only.** The site always shows the light design, even when the visitor's device is set to dark mode.
- **Bilingual:** English and Tok Pisin. The switch is in the top banner and the choice is remembered on the visitor's device.
- **Structure from GPHA:** official banner, masthead, sticky red menu, homepage sections that can be reordered, and an `/admin` area.

## 2. Colours
All colours are defined in one place in [app/globals.css](../app/globals.css#L2-L28).

| Name | Hex | Used for |
|---|---|---|
| Primary (clay red) | `#8E1F17` | Menu bar, main buttons, active filter chips, chat button |
| Accent (antique gold) | `#C9A23F` | Focus outlines, key-facts top border, footer headings, rings around portraits and photos |
| Ink (warm black) | `#1E1611` | Official banner, masthead, footer, maintenance screen |
| Ink 2 | `#2B2019` | Raised dark surfaces (search box) |
| Ochre | `#E3C792` | Menu underline, "Opening soon" label |
| Ochre 2 | `#EBD9B4` | Start of the hero gradient |
| Background (sand) | `#F4EDE0` | Page background |
| Surface | `#FBF7EF` | Cards, forms, panels |
| Sunk | `#EFE4D1` | Every second homepage section, announcement bar |
| Text | `#2A1F17` | Body text |
| Muted text | `#6B5C4E` | Supporting text, card details |
| Lines | `#DCCDB4` | Borders and dividers |
| Highlight text | `#8E1F17` | Small labels above headings, highlighted word in the hero headline, key-fact numbers |
| Text on ink | `#F3E9D8` / `#C9BBA6` | Text on dark backgrounds (normal / muted) |
| Status | `#1F7A3D` / `#B26A00` / `#B42318` | Success / warning / danger |
| "On now" label | `#2E6B45` | Exhibition status label |
| "Past" label | `#6E6155` | Exhibition status label |

## 3. Typography
- **Headings:** *Bricolage Grotesque* (weights 500, 700, 800), loaded with `next/font`.
- **Body text:** *Source Sans 3* (400, 600, 700), base size 16px, line height 1.6.
- **Small labels above headings:** 0.75rem, uppercase, letter spacing 0.14em, bold, red.

| Heading | Size |
|---|---|
| Hero headline | 2rem to 3.6rem, weight 800 |
| Inner page title | 1.8rem to 2.8rem |
| Section title | 1.5rem to 2.2rem |
| Card title | 1.15rem |

- The site title in the masthead stays on one line and shrinks to fit its space.
- Numbers in key facts, tables and the countdown use equal-width digits so they line up.

## 4. Layout system
- **Content width:** at most 1180px, centred, with at least 16px side padding. The padding allows for phone notches.
- **Corners:** 0.5rem radius everywhere. Labels and chips are fully rounded.
- **Section spacing:** 2.5rem to 4rem above and below each section. Homepage sections alternate between sand and sunk backgrounds.
- **Card grid:** cards are at least 260px wide and wrap to fit the screen, with 1.25rem gaps.
- **Two-column layout:** used for Visit, Contact and About. It becomes one column below 760px.
- **Breakpoints:**

| Width | What changes |
|---|---|
| 820px | Masthead search box is hidden; logos shrink to 60px |
| 760px | Hero, two-column layouts and footer stack; key facts go to 2 per row |
| 640px | Director's welcome stacks |
| 600px | Logos shrink to 46px; tagline is hidden |
| 480px | Image editor rows in admin stack |

## 5. Site shell (on every page)
The site layout is in [app/(site)/layout.tsx](../app/(site)/layout.tsx). From top to bottom:

1. **Skip to content link.** Hidden until someone presses Tab.
2. **Official banner.** Dark strip with "An official website of the Government of Papua New Guinea" and the English / Tok Pisin switch. The selected language is highlighted in gold.
3. **Masthead.** Dark band with:
   - the PNG national emblem on the left
   - "Papua New Guinea", the site title and the tagline
   - a search box with a red Search button
   - the NMAG seal on the right
   - The "&" in the title is shown in white.
4. **Main menu.** Red bar that stays at the top while scrolling, with an ochre bottom border.
   - The current page is underlined in ochre.
   - On small screens the menu scrolls sideways.
   - A gold **Admin** link sits on the right.
   - Items and their Tok Pisin labels come from settings: Home, About, Exhibitions, Collections, Plan a Visit, Learning, News, Contact.
5. **Announcement bar** (optional). A "NOTICE" label, the message, and an × to dismiss it.
6. **Page content.**
7. **Footer.** Dark background with four columns:
   - the seal and an about text
   - Visit links
   - Explore links
   - Contact details: address, phone and email, which can be tapped to call or email
   - Below the columns is a legal strip: copyright, then Privacy · Disclaimer · Copyright · Accessibility. These four are plain text, not links yet.
8. **Floating buttons** in the bottom-right corner:
   - **Help chat (red ?):** opens a 300px panel with a greeting and quick-question buttons, each with an icon. Only one answer shows at a time, and it briefly highlights in ochre. Opening hours and entry fees answers come live from the Visit settings.
   - **Back to top (dark, with a gold arrow).**

## 6. Homepage
The homepage is in [app/(site)/page.tsx](../app/(site)/page.tsx).

- **Hero slider:**
  - Each slide has an optional label, a headline (one word can be highlighted in red), text, a main button and a "Plan a visit" button.
  - On the right is a circular artwork: woven gold and black rings around the national emblem. If a slide has an uploaded photo, the photo goes inside a gold-ringed circle instead.
  - Slides change every 7 seconds. They pause while the mouse is over them, and don't move at all if the visitor has asked their device to reduce motion. Bar-shaped dots let visitors pick a slide.
- **Sections below the hero.** Admins can turn each one on or off and change their order:

| Section | Design |
|---|---|
| Key facts | 4 boxes (2 per row on mobile) with a gold top border and large red numbers |
| Director's welcome | Oval portrait (photo, or initials on a red-to-black gradient) next to a quote and the Director's name |
| Exhibitions | "What's on": up to 3 current or upcoming exhibition cards |
| Collections | "The national collection": 3 collection cards |
| Visit | Opening hours and entry fees as two lists side by side, plus the address |
| News | "Latest from the museum": 3 news cards |

Each section starts with a header: a small label, the title, an optional description, and an outline "See all →" button.

## 7. Inner pages
Every inner page starts with a sand-gradient header containing a breadcrumb (Home / …), the page title and an introduction.

| Page | Contents |
|---|---|
| `/about` | Mandate text and a "What we value" list (Kastom, Conservation, Access, Research) |
| `/exhibitions` | Filter chips (All / On now / Opening soon / Past) and a card grid |
| `/collections` | Text search, a type dropdown and a card grid |
| `/visit` | Opening hours and entry fees |
| `/learn` | Learning and school-visit cards |
| `/news` | All news cards |
| `/contact` | Contact form on the left (name, email, topic, message); address, phone and email on the right |
| `/search?q=` | Results from exhibitions, collections, news and learning, each with a type label |

## 8. Cards
The cards are in [components/cards.tsx](../components/cards.tsx). Each has a light surface, a thin border and rounded corners. On hover it lifts slightly and gets a shadow.

- **Top image:** the uploaded photo if there is one. Otherwise one of **6 built-in patterns** that echo PNG designs:
  - diagonal red stripes
  - gold sun on dark
  - red diamond lattice
  - woven gold band over black
  - gold dots on a dark gradient
  - black-and-cream checks
- **Shapes:**

| Card | Image shape | Shows |
|---|---|---|
| Exhibition | 16:9 | Status label, region, title, summary, gallery and dates |
| Collection | 3:1 | Type, name, text, note |
| News | 2:1 | Category label, title, excerpt, date |
| Learning | 3:1 | Title, text |

- **Status labels:** On now (green), Opening soon (ochre), Past (grey-brown).

## 9. Buttons and form fields
- **Buttons:**
  - Primary: red with white text
  - Accent: gold with dark text
  - Outline: a border in the text colour
  - A small size is also available
- **Chips:** rounded and outlined. Selected chips turn red.
- **Form fields:** surface background, thin border, 0.5rem corners, labels in semi-bold. Forms are at most 560px wide.

## 10. Maintenance and Coming Soon screen
This is the "Closed for Rehanging" screen, in [components/Gate.tsx](../components/Gate.tsx). When Site Mode isn't "Live", it replaces the whole site.

- Full-height dark background with a soft warm glow in the middle.
- The NMAG seal sits inside a slowly turning gold ring (one turn every 60 seconds, still if the visitor has asked to reduce motion).
- Below it:
  - a small label, the title, the message, and a Tok Pisin line in italics
  - a short gold divider
  - details: "Back online", "Galleries open" and the phone number. In Coming Soon mode, a countdown in days, hours and minutes replaces these.
- A bottom strip shows the official banner text and an "Admin sign-in" link.

## 11. Admin area (`/admin`)
- A narrow centred column (720px) with surface panels, using the same colours as the site.
- It currently has:
  - a "Backend not connected yet" message when there's no backend
  - Amplify's sign-in screen with sign-up hidden, plus two-factor setup
  - a dashboard showing who is signed in, their role, and a list of the editing screens still to come

## 12. Accessibility
- Skip link, visible gold focus outline, and correct menu and button states for screen readers.
- The slider is labelled as a carousel, the chat panel is a dialog, and chat answers are read out by screen readers.
- Slider, seal ring and scrolling respect the visitor's reduce-motion setting.
- The page language changes to Tok Pisin when it's selected. Every image has a description or is marked as decorative.

## 13. Where the content comes from
- Every text, menu item, section order, widget setting and Site Mode setting comes from the CMS ([lib/types.ts](../lib/types.ts)).
- When the CMS is empty or the backend isn't connected, the site shows the demo's sample content ([lib/seed.ts](../lib/seed.ts)).
- Pages refresh with new content at most every 5 minutes.

## 14. Small issues worth tidying
- **Duplicated styles:** the rules for uploaded pictures appear twice in `globals.css` (around lines 99–110 and 237–244).
- **Outdated comments:** some stylesheet comments mention dark mode and "hash-routed pages", which no longer apply.
- **Footer legal links:** Privacy, Disclaimer, Copyright and Accessibility are plain text, and there are no pages for them yet.
- **No detail pages:** there are no single exhibition or news pages; cards don't link anywhere, and search results only link to the list pages.
