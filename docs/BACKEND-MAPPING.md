# Backend mapping: GPHA → NMAG

The reference backend is `PNG-Digital-Government/gpha` (used as a read-only reference; nothing was changed in that repo). GPHA is already Amplify Gen 2, so most features carry over directly; the differences are about what a museum needs instead of a health authority.

## Platform and security

| GPHA | NMAG | Notes |
|---|---|---|
| Cognito, email sign-in | Same (`amplify/auth/resource.ts`) | |
| Groups: SuperAdministrator, Administrator, Editor, Contributor | Same four groups | Matches the approved demo's three roles, plus GPHA's Super Administrator for managing admins |
| MFA required, authenticator app (TOTP) | Same | Amplify's sign-in screen shows the QR code on first sign-in |
| 12-char password policy, 3-day temp passwords, 60-min tokens, 12-hour session, token revocation | Same (`amplify/backend.ts`) | |
| — | Cognito "admin creates users only" | Added: blocks self sign-up even through the Cognito API |
| 30-minute idle sign-out | Same (`lib/admin/use-idle-sign-out.ts`) | |
| `proxy.ts` server gate for `/admin` (aws-jwt-verify) | `middleware.ts` | GPHA is on Next 16 (`proxy.ts`); on Next 15 the same code is `middleware.ts` |
| Custom `/admin/login` page | `/admin/login` with Amplify `<Authenticator>` | Amplify UI `<Authenticator>`, styled in Night & Ochre |
| Point-in-time recovery on all tables | Same | |
| AuditEvent TTL (1 year) | Same | |
| S3 bucket private + CloudFront with Origin Access Control, versioning, TLS-only policy, `mediaCdnDomain` output | Same | Pictures are plain CDN URLs, so `next/image` and visitors' browsers can load them |
| Content-Security-Policy and security headers | Same (`next.config.ts`) | Geolocation removed (no map) |
| `amplify.yml` with `npm install` (not `npm ci`) | Same | GPHA notes `npm ci` fails on bundled Amplify dependencies |
| CI: lint, type-check, backend synth, build | Same (`.github/workflows/ci.yml`) | NMAG builds in mock mode, so CI needs no placeholder outputs |

## Data models

| GPHA model | NMAG model | Public access | Staff access |
|---|---|---|---|
| NewsArticle (slug, status draft/pending/scheduled/published/archived, expiresAt, body blocks) | **NewsArticle** (slug, status draft/published/archived, expiresAt, body paragraphs, tags, image) | read | Super/Admin/Editor full; Contributor create/read/update |
| HealthProgram | **Exhibition** (slug, phase On now / Opening soon / Past, start/end dates, gallery, body, pattern, image, status) | read | as News |
| Facility (explorer) | **CollectionArea** (name, type, note, text, image, status) | read | as News |
| HealthGuide | **LearningItem** (title, text, image, status) | read | as News |
| CoreValue | **CoreValue** (About "What we value") | read | Super/Admin/Editor full |
| SiteSettings singleton (identity, hero, welcome, sections, footer, widgets, siteMode, legal…) | **SiteSettings** (identity, header, footer, siteMode) + **PageSettings** (welcome, keyFacts, sections, visit, about, legal, widgets, chat) | read | SiteSettings: Super/Admin. PageSettings: Super/Admin/Editor |
| SiteSettings.hero JSON | **HeroSlide** model | read | Super/Admin/Editor full |
| ContactMessage (create-only for visitors) | **ContactMessage** | create only | Super/Admin/Editor full |
| AppointmentRequest + submitAppointmentRequest + trackRequest | **VisitRequest** + `submitVisitRequest` + `trackRequest` (school and group visit bookings, reference `SV-XXXXXX`) | via function only | Super/Admin/Editor full |
| NotificationSettings | **NotificationSettings** (enquiry and booking recipients) | none | Super/Admin |
| AuditEvent | **AuditEvent** (append-only) | none | Admins read; everyone creates |
| DeletedItem (Trash) | **DeletedItem** (30 days) | none | Super/Admin/Editor |
| listCustomizerUsers / create / changeRole / delete / restore / purge | **listStaffUsers / createStaffUser / changeStaffUserRole / disableStaffUser / enableStaffUser / deleteStaffUser** | none | Super/Admin (only a Super Admin can manage Super Admins) |
| notifyRequester | **notifyRequester** (bookings) | none | Super/Admin/Editor |

## Functions

| GPHA | NMAG |
|---|---|
| `user-admin` | `user-admin` (same logic, renamed operations) |
| `notifications` (SES on JobApplication, TenderSubmission, ContactMessage, Feedback, AppointmentRequest streams; notifyApplicant; notifyRequester) | `notifications` (ContactMessage and VisitRequest streams; notifyRequester for bookings) |
| `public-requests` (feedback + appointments + tracking) | `public-requests` (visit bookings + tracking) |
| `close-expired` (daily: close vacancies and tenders) | `exhibition-status` (daily: move exhibitions to On now / Past by date) |
| `health-data-sync` (DHIS2 import) | not carried over (no NMAG equivalent) |

## Storage folders

| GPHA | NMAG | Who can upload |
|---|---|---|
| `site-assets/*` | `site-assets/*` (hero slides, Director's portrait) | Super/Admin/Editor |
| `content-images/*`, `article-images/*` | `content-images/*` (exhibitions, collections, learning, news) | Super/Admin/Editor; Contributor upload only (no delete) |
| `applications/*`, `tender-submissions/*` (private, blocked on CDN) | not needed | — |

## Which page uses what

| Page / component | Model | Action |
|---|---|---|
| Site shell: banner, menu, announcement, footer, help chat, Site Mode screen | SiteSettings, PageSettings | get |
| `/` | PageSettings, HeroSlide, Exhibition, CollectionArea, NewsArticle | get / list |
| `/about` | PageSettings, CoreValue | get / list |
| `/exhibitions`, `/exhibitions/[slug]` | Exhibition | list / get by slug |
| `/collections` | CollectionArea | list |
| `/visit` | PageSettings | get |
| `/learn` | LearningItem; VisitRequest | list; `submitVisitRequest` |
| `/track` | VisitRequest | `trackRequest` |
| `/news`, `/news/[slug]` | NewsArticle | list / get by slug |
| `/contact` | ContactMessage | create |
| `/search` | Exhibition, CollectionArea, NewsArticle, LearningItem | list, filtered on the server |
| `/privacy`, `/disclaimer`, `/copyright`, `/accessibility` | PageSettings | get |
| `/admin` | every model above, storage, user-admin | list / get / create / update / delete, upload |

## GPHA features not carried over

These have no page in the NMAG blueprint. Each could be added later the same way GPHA does it.

| GPHA feature | Why not |
|---|---|
| Careers (JobPosting, JobApplication, CV uploads) | No careers page in the blueprint |
| Tenders (Tender, TenderSubmission, bid uploads) | No procurement page |
| Feedback & complaints with tracking | No feedback page; contact form covers it |
| Facility directory, maps, availability | Health-specific |
| Health indicators, DHIS2 import, IntegrationSettings | Health-specific |
| Outreach calendar and `.ics` feed | No events page (could become a museum events calendar) |
| Health alerts and alert banner | The announcement bar covers notices |
| PlatformSettings (search, approvals, scheduling, open data) | Not needed at this size; Contributor drafts cover approvals |
| Publications, Executives, Directorates | No page in the blueprint |
| Analytics page views | Not in the blueprint; can use Amplify/CloudFront metrics instead |
| Revision history (90-day edit versions) | Trash and Backup cover recovery; can be added |
| Media library (MediaAsset) | Pictures upload per item; a shared library can be added |
| RSS feed, offline service worker | Not in the blueprint; quick to add (`sitemap.xml` and `robots.txt` are included) |
