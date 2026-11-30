# Decisions and assumptions

A record of the design and technical choices in this project and the open items that need an owner's decision. GPHA (`PNG-Digital-Government/gpha`) is the reference implementation.

## Current status

- `npm run typecheck`, `npm run lint` and `npm run build:mock` pass with no errors or warnings. On a production server in mock mode, every public page returns 200, unknown pages return 404, and internal links resolve.
- Runtime dependencies have no known vulnerabilities (`npm audit --omit=dev`). The findings that remain are in the Amplify and CDK build tooling (dev dependencies only) and have no upstream fix yet.
- The AWS backend has not been deployed yet. Until it is, the Admin Panel shows "Backend not connected" and the public site shows the sample content.

## Open items

1. **AWS account and region** for Amplify Hosting, and access for developers through IAM Identity Center.
2. **Content sign-off by NMAG:** opening hours, fees, phone and email, key facts, exhibition titles and text, the Director's name, all Tok Pisin labels (menu, filters, headings, Maintenance and Coming Soon lines), and the Privacy, Disclaimer, Copyright and Accessibility text.
3. **SES sender address** for email alerts (e.g. `no-reply@museum.gov.pg`), verified in Amazon SES, with SES production access requested.
4. **Production domain**, set as `SITE_URL` on the production branch.

## Choices made

**Stack**
- **Next.js 15.5 and React 19**, not GPHA's Next 16. `@aws-amplify/adapter-nextjs` and `@aws-amplify/ui-react` are proven on 15. Moving to 16 later means renaming `middleware.ts` to `proxy.ts`, as GPHA does.
- `postcss` is pinned to a patched 8.5 release through `overrides` in `package.json`, because Next 15 bundles a vulnerable 8.4 release. Remove the override after upgrading to Next 16.
- Amplify backend packages match GPHA's versions (`@aws-amplify/backend` 1.25, `aws-cdk-lib` 2.277).
- **Styling:** plain CSS with CSS variables, plus a CSS Module for the Admin Panel. All tokens are in `app/tokens.css`. The approved demo uses the same approach, so the design carries over exactly. `admin.module.css` keeps Admin styles out of the public site.
- The project follows the `amplify-next-template` structure (`amplify/`, `amplify.yml`, config files), without the template's Todo model.

**Roles**
- Four Cognito groups, as in GPHA: SuperAdministrator, Administrator, Editor and Contributor. They replace the stage-2 groups (`ADMINISTRATOR`, `EDITOR`, `CONTRIBUTOR`). To change the set, edit `groups` in `amplify/auth/resource.ts` and the rules in `amplify/data/resource.ts`.
- Contributors cannot publish: what they create is saved as a draft. As in GPHA, the Admin Panel enforces this. The API stops Contributors deleting, but a Contributor calling the API directly could set a status.
- Drafts are hidden by the website's data layer, not by the API: as in GPHA, the public API key can read every content row. Drafts must not contain confidential information.

**Data**
- Settings are split into **SiteSettings** (identity, header, footer, Site Mode: Administrators only) and **PageSettings** (homepage, visit info, about, legal pages, widgets, chat: Editors too). This lets the API restrict branding, header, footer and Site Mode to Administrators, which a single row can't do.
- Anonymous visitors cannot create the settings row. The seed script or the first Admin save creates it; until then, the site shows sample content.
- Hero slides are their own model (GPHA stores them as JSON in settings), so each slide has its own order, status and picture.
- Exhibition status is a phase (`ON_NOW`, `OPENING_SOON`, `PAST`) plus optional dates. The daily `exhibition-status` function moves exhibitions along by date. The "Dates" field stays free text for display ("Permanent", "Until 28 Feb 2027").
- Sample content is used only while no settings rows exist. After that, an empty list shows an empty message, so deleting the last news article doesn't bring the sample news back.

**Reading data**
- Server pages read as an anonymous visitor through `runWithAmplifyServerContext` without a request context (`lib/data/core.ts`). Reading cookies would make every page dynamic; this way pages are cached and refresh at most every 5 minutes.
- After each Admin save, the panel calls `/api/revalidate` (verified against the staff member's Cognito token), so changes appear at once.
- If the backend can't be reached, a page shows its error state; under ISR the last good version keeps being served.

**Forms**
- The **contact form** saves a `ContactMessage`, and staff are emailed if alerts are on.
- **School and group visit booking** on `/learn#book` is the museum version of GPHA's appointment requests. The server sets a reference (`SV-XXXXXX`), and `/track` shows its status. The "Book a school visit" hero button links to it.
- Newsletter sign-up was removed from the design on 22 Oct 2026.

**Blueprint section 14 issues, fixed**
- Duplicated picture styles in `globals.css`: removed.
- Outdated comments about dark mode and hash routing: removed. Tokens moved to `app/tokens.css`.
- Footer legal links now go to real pages (`/privacy`, `/disclaimer`, `/copyright`, `/accessibility`), editable in Admin → Pages & Visit Info.
- Detail pages added: `/exhibitions/[slug]` and `/news/[slug]`. Exhibition and news cards and search results link to them. Collection and learning cards have no detail page, as in the blueprint.

**Additions beyond the blueprint**
- Tok Pisin labels on the exhibition filter chips and several headings (to be confirmed).
- Homepage sections alternate sand and sunk backgrounds in whatever order an admin sets.
- `/visit` has a "Getting here" block, which the footer links to.
- `robots.txt` and `sitemap.xml`. `/admin` and `/search` are marked no-index.
- The loading skeleton applies only to `/search` and `/track`. A site-wide `loading.tsx` made unknown detail pages return 200 instead of 404, because streaming starts before the 404 is known.

**Mock mode**
- `NEXT_PUBLIC_USE_MOCK_DATA=true`, or a missing `amplify_outputs.json`, runs the public site on `lib/seed.ts`. Forms show their success screens without sending. The Admin Panel requires a real backend, so that no change appears to save and then vanishes.

**Seed script**
- `scripts/seed.ts` writes straight to DynamoDB with the developer's AWS credentials, finding the tables from `amplify_outputs.json`. It needs no staff sign-in. As in GPHA, it doesn't use Amplify's seed feature, which requires a signed-in user.
