# NMAG website

Website for the **National Museum & Art Gallery (NMAG) of Papua New Guinea**: Next.js (App Router, TypeScript) with an **AWS Amplify Gen 2** backend modelled on the GPHA reference site.

- **Design:** "Night & Ochre", light mode only, English / Tok Pisin, built to [`docs/FRONTEND-BLUEPRINT.md`](docs/FRONTEND-BLUEPRINT.md). The approved clickable demo is in [`demo/index.html`](demo/index.html).
- **Content:** every page reads from the backend through `lib/data/*`. With no backend (or in mock mode) the site shows the sample content in `lib/seed.ts`.
- **Admin Panel:** `/admin`, invite-only staff sign-in with an authenticator app, four roles, editing screens for every content type, picture uploads, inbox, Trash, activity log and backup.

See [`docs/BACKEND-MAPPING.md`](docs/BACKEND-MAPPING.md) for how each GPHA backend feature maps to this project, and [`docs/DECISIONS.md`](docs/DECISIONS.md) for the choices made and what still needs your input.

## 1. Install

You need **Node.js 20.9 or newer** (22 recommended).

```bash
npm install
```

`package-lock.json` is committed, so every install and build uses the same versions. Commit it again whenever dependencies change.

## 2. Run without AWS (mock mode)

```bash
cp .env.example .env.local     # contains NEXT_PUBLIC_USE_MOCK_DATA=true
npm run dev                    # http://localhost:3000
```

Or, without the env file: `npm run dev:mock`. Mock mode also switches on by itself when there's no `amplify_outputs.json`.

In mock mode:
- every page shows the sample content;
- the contact and booking forms validate and show their success screens, but send nothing (try tracking `SV-DEMO42`);
- `/admin` explains that the backend isn't connected.

## 3. Run with your own AWS backend (sandbox)

You need an AWS account with credentials set up on your computer (`aws configure` or `aws sso login`). See [Amplify's guide](https://docs.amplify.aws/nextjs/start/account-setup/).

```bash
npx ampx sandbox      # terminal 1: deploys a personal backend and writes amplify_outputs.json; keep it running
npm run seed          # terminal 2, once: copies the sample content into the new backend
npm run dev           # terminal 2: http://localhost:3000
```

Remove `NEXT_PUBLIC_USE_MOCK_DATA=true` from `.env.local` (or delete the file) so the site uses the backend. Restart `npm run dev` after `amplify_outputs.json` appears or changes.

`npm run seed` only fills empty tables. `npm run seed -- --force` adds the sample rows again (and overwrites the two settings rows).

## 4. Create the first staff account

Accounts are invite-only. The first **Super Administrator** is created with the AWS CLI; after that, everyone else is invited from **Admin → Users**.

Find the user pool id in `amplify_outputs.json` (`auth.user_pool_id`), then:

```bash
POOL=<user_pool_id>
EMAIL=you@museum.gov.pg

aws cognito-idp admin-create-user --user-pool-id $POOL --username $EMAIL \
  --user-attributes Name=email,Value=$EMAIL Name=email_verified,Value=true --message-action SUPPRESS
aws cognito-idp admin-set-user-password --user-pool-id $POOL --username $EMAIL \
  --password '<a strong unique password, 12+ chars with upper, lower, number, symbol>' --permanent
aws cognito-idp admin-add-user-to-group --user-pool-id $POOL --username $EMAIL --group-name SuperAdministrator
```

(You can also do this in the AWS console: **Cognito → User pools → your pool → Users**, then **Groups → SuperAdministrator → Add user**.)

Go to `http://localhost:3000/admin`, sign in, and scan the QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy…). Two-step sign-in is required for every account.

### Two-step sign-in on a backend that was already deployed

Cognito only lets a user pool *require* MFA when the pool is first created. If a user pool from an earlier stage already exists without it (for example a stage-2 sandbox or branch), the deploy can fail on the MFA setting. Don't switch to `mode: "OPTIONAL"` to get past it: this Admin Panel relies on Cognito to enforce two-step sign-in, so staff could then sign in without it. Instead, recreate the pool. For a sandbox, run `npx ampx sandbox delete`, then `npx ampx sandbox`. For a hosted branch, deploy to a new branch. Staff then need to be invited again. The stage-2 group names (`ADMINISTRATOR`, `EDITOR`, `CONTRIBUTOR`) have also changed to the four groups below.

### Roles

| Role | Can do |
|---|---|
| Super Administrator | Everything, including managing other Super Administrators |
| Administrator | Everything else: content, homepage, pages, design (identity, header, footer, Site Mode), users, email alerts, activity, backup |
| Editor | Content (incl. delete and publish), homepage, pages & visit info, widgets, messages, visit bookings, Trash |
| Contributor | Add and edit content only. What they add is saved as a draft for an Editor to publish |

The same rules are enforced by the API (`amplify/data/resource.ts`) and storage (`amplify/storage/resource.ts`), not only by the Admin screens.

## 5. Email alerts (optional)

New contact messages and visit bookings can email staff through Amazon SES:

1. In the AWS console, **SES → Verified identities**: verify the sender address or your domain (e.g. `museum.gov.pg`).
2. New SES accounts are in the SES sandbox and can only send to verified addresses. Request production access when you're ready.
3. In **Admin → Email alerts**, switch alerts on and enter the sender and recipients.

Nothing is emailed until step 3.

## 6. Deploy with Amplify Hosting

1. Push this project to your GitHub repository.
2. AWS console → **Amplify → Create new app → GitHub**, choose the repository and branch.
3. Amplify reads `amplify.yml`: it deploys the backend (`ampx pipeline-deploy`), then builds the site. No other environment variables are required, but set `SITE_URL` (e.g. `https://www.museum.gov.pg`) on the production branch: `sitemap.xml`, `robots.txt` and link previews use it, and without it they point at `http://localhost:3000`.
4. After the first deploy, download `amplify_outputs.json` from the Amplify console (branch → **Deployed backend resources**) if you want to run `npm run seed` or the CLI commands above against it, then create the first Super Administrator (step 4) using that branch's user pool.
5. Add your domain under **Hosting → Custom domains**.

Each branch gets its own backend. The public API key lasts 365 days; any backend redeploy before then renews it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `dev:mock` | Development server (mock: sample content, no AWS) |
| `npm run build` / `build:mock` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript for the site and for `amplify/` |
| `npm run sandbox` | Same as `npx ampx sandbox` |
| `npm run seed` | Copy the sample content into the backend |

`.github/workflows/ci.yml` runs lint, type-check, a local backend synth (nothing is deployed) and a mock-mode build on every push and pull request.

## Project layout

```
amplify/                 backend: auth, data (schema + rules), storage, functions, backend.ts (CloudFront, security)
  functions/             user-admin, notifications (SES), public-requests (visit bookings), exhibition-status (daily)
app/(site)/              public pages and the site shell (banner, masthead, menu, footer, help chat)
app/admin/               staff sign-in and the Admin Panel
app/api/revalidate/      refreshes public pages straight after an Admin save
app/tokens.css           every colour, font and radius (one place)
components/              site components; components/admin/ for the Admin Panel
lib/data/                all data access (server reads, visitor forms)
lib/admin/               Admin Panel client, roles, field definitions
lib/seed.ts              sample content (mock mode, empty CMS, seed script)
scripts/seed.ts          seeds a deployed backend
middleware.ts            server-side gate for /admin
demo/index.html          the approved clickable demo
docs/                    backend mapping and decisions
```
