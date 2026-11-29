# Decisions and assumptions

## Status (26 Nov 2026)

- `npm install`, `npm run typecheck`, `npm run lint` and `npm run build:mock` all pass with no errors or warnings. The mock build prerenders 24 pages, and the dev server runs on sample content. A production-server smoke test passed: every page returns 200, unknown pages return 404, and there are no broken internal links.
- Fixed on 26 Nov: unknown exhibition and news addresses returned 200 instead of 404. The site-wide `loading.tsx` started streaming before the 404 was known, so it now applies only to `/search` and `/track`. Also added `robots.txt` and `sitemap.xml` (set `SITE_URL` in production), and restored the stage-2 branded staff invitation and verification emails.
- **The AWS backend hasn't been deployed yet**, so the Admin Panel shows "Backend not connected". To connect it, set up AWS credentials, then run `npx ampx sandbox` and `npm run seed`, and create the first Super Administrator (README, sections 3 and 4).

## Needs your input

1. **AWS credentials** on the development computer (`aws configure` or `aws sso login`), so the sandbox can be deployed.
2. **All sample content needs confirming with NMAG:** opening hours, fees, phone and email, key facts, exhibition titles and text, the Director's name, all Tok Pisin labels (menu, filters, headings), the Maintenance/Coming Soon Tok Pisin lines, and the Privacy / Disclaimer / Copyright / Accessibility text.
3. **SES sender:** decide which address sends email alerts (e.g. `no-reply@museum.gov.pg`) and verify it in Amazon SES.
4. **AWS region and account** for Amplify Hosting.

## Choices made

**Stack**
- **Next.js 15.5 + React 19**, not GPHA's Next 16. `@aws-amplify/adapter-nextjs` and `@aws-amplify/ui-react` are proven on 15. The template's Next 14.2.10 is out of date. Upgrading to 16 later means renaming `middleware.ts` to `proxy.ts` (as GPHA does).
- Amplify backend packages use the same versions as GPHA (`@aws-amplify/backend` 1.25, `aws-cdk-lib` 2.277).
- **Styling: plain CSS with CSS variables, plus a CSS Module for the Admin Panel.** All tokens are in `app/tokens.css`. The existing NMAG code and the approved demo were already written this way, so the design carries over exactly with nothing translated into Tailwind classes. The Admin Panel uses `admin.module.css` so its styles can't leak into the public site.
- Started from the stage-1 NMAG code (which already follows the `amplify-next-template` structure: `amplify/`, `amplify.yml`, config files) rather than a fresh copy of the template. The template's Todo model isn't present.

**Roles**
- Your brief said a single `ADMINS` group; the approved demo has Administrator / Editor / Contributor, and GPHA adds Super Administrator. **I used GPHA's four groups.** If you really want one group, change `groups` in `amplify/auth/resource.ts` and the rules in `amplify/data/resource.ts`.
- Contributors can't publish: what they create is saved as a draft. Like GPHA, this is enforced in the Admin Panel; the API stops Contributors deleting, but doesn't stop a determined Contributor setting a status by calling the API directly.
- Drafts are hidden by the website's data layer, not by the API: as in GPHA, the public API key can read every content row. Don't put anything confidential in a draft.

**Data**
- Settings are split into **SiteSettings** (identity, header, footer, Site Mode: Administrators only) and **PageSettings** (homepage, visit info, about, legal pages, widgets, chat: Editors too). GPHA keeps one row, but your stage-2 notes say Brand, Header, Footer and Site Mode should be Administrator-only at the API level; one row can't do that.
- GPHA lets anonymous visitors create the settings row on first load. NMAG doesn't: the row is created by the seed script or on the first Admin save. Until then, the site shows sample content.
- Hero slides are their own model (GPHA stores them as JSON in settings) so each slide gets ordering, a status and a picture through the normal content screen.
- Exhibition status is stored as a phase (`ON_NOW`, `OPENING_SOON`, `PAST`) plus optional real dates. The daily `exhibition-status` function moves exhibitions along by date; the "Dates" text stays free text for display ("Permanent", "Until 28 Feb 2027").
- "Sample until the CMS has content" is decided once for the whole site (no settings rows yet). After that, an empty list shows an empty message rather than sample items, so deleting the last news article doesn't bring the sample news back.

**Reading data**
- Server pages read as an anonymous visitor through `runWithAmplifyServerContext` with no request context (`lib/data/core.ts`), not `generateServerClientUsingCookies`. Reading cookies would make every page dynamic; this way pages are cached and refresh at most every 5 minutes, as the blueprint says.
- After any Admin save the panel calls `/api/revalidate` (checked against the staff member's Cognito token), so changes show at once.
- If the backend can't be reached, a page shows its error state; under ISR the last good version keeps being served.

**Forms**
- **Contact form** saves a `ContactMessage` (staff are emailed if alerts are on). It no longer opens the visitor's email app.
- **School and group visit booking** on `/learn#book` is the museum version of GPHA's appointment requests: the server sets a reference (`SV-XXXXXX`), and `/track` shows its status. The blueprint didn't have this page; your brief asked for bookings, and the "Book a school visit" hero button needed somewhere to go.
- Newsletter sign-up isn't included: it was removed from the design on 22 Oct 2026.

**Blueprint §14 issues, fixed**
- Duplicated picture styles in `globals.css`: removed.
- Outdated comments about dark mode and hash routing: removed. Tokens moved to `app/tokens.css`.
- Footer legal links: now real pages (`/privacy`, `/disclaimer`, `/copyright`, `/accessibility`), editable in Admin → Pages & Visit Info.
- No detail pages: added `/exhibitions/[slug]` and `/news/[slug]`. Exhibition and news cards and search results now link to them. Collection and learning cards still have no detail page, as in the blueprint.

**Small additions beyond the blueprint**
- Exhibition filter chips and several headings have Tok Pisin labels (to confirm).
- Homepage sections alternate sand / sunk backgrounds in whatever order an admin puts them (the stage-1 code fixed the colour per section).
- `/admin` pages and `/search` are marked no-index.
- `/visit` gained a "Getting here" block (the footer already linked to it).

**Mock mode**
- `NEXT_PUBLIC_USE_MOCK_DATA=true`, or no `amplify_outputs.json`, runs the whole public site on `lib/seed.ts`. Forms show their success screens without sending. The Admin Panel needs a real backend (a mock admin would let people "save" changes that vanish).

**Seed script**
- `scripts/seed.ts` writes straight to DynamoDB with your AWS credentials, finding the tables from `amplify_outputs.json`. It needs no staff sign-in or MFA. Like GPHA, it doesn't use Amplify's seed feature, which would need a signed-in user.
