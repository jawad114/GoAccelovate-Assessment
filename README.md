# Resource Directory

A Progressive Web App for finding local practices and services. Practices submit a survey,
an admin approves it, and it appears in a searchable public directory. Built with Next.js 16
(App Router), TypeScript, PostgreSQL, Prisma, NextAuth, Nodemailer, PostHog, Tailwind CSS,
shadcn/ui and Recharts.

## Live environments

| Environment | Branch | URL                                             |
| ----------- | ------ | ----------------------------------------------- |
| Development | `dev`  | https://web-development-0c6bf954.up.railway.app |
| Test        | `test` | https://web-test-8a534368.up.railway.app        |

The admin portal is at `/admin` on both. Admin credentials are not stored in this
repository; they are shared privately. Each environment's first admin is created by the seed
from its own `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` Railway variables.

## Features

**Public site**

- Directory of approved resources as cards or a list, with search by name, category or
  address, a category filter, A to Z and Z to A sorting, and server-side pagination
  (10 per page).
- A different random order every day, stable within the day.
- "My location" sorts by distance (nearest or farthest) and shows the distance on each card.
- A Read more drawer with every answer the practice gave, grouped by survey section.
- A public survey rendered from the stored survey definition, with validation, image
  upload, Other and N/A options, terms acknowledgement and spam protection.
- Installable PWA with an offline page and an Install App button.

**Admin portal** (`/admin`)

- Sign in with email and password (NextAuth credentials, bcrypt hashes, rate limited).
- Dashboard: website sessions from PostHog, live resources, pending responses, active
  admins, and a bar chart of category use with year, month and date range filters.
- Survey builder: create, edit, duplicate, publish, unpublish and delete surveys; add, edit,
  remove and reorder fields (drag and drop or arrow buttons); map fields to the card; live
  preview. Publishing creates a new version.
- Survey responses: search, status filter, full detail view, approve or reject with a note.
  Approving publishes the response as a resource.
- Resources: search, category and status filters, edit, delete, activate and deactivate.
- Admins: invite by email, edit name, role and status, delete, revoke or resend invitations.
- Notification centre with an unread badge; new admins trigger an in-app and an email
  notification to existing admins.
- Role-based permissions (super admin, admin, viewer) and an activity log of every change.

## Branching and environments

| Branch | Purpose                         | Deploys to                  |
| ------ | ------------------------------- | --------------------------- |
| `dev`  | Integration branch for all work | Railway **development** env |
| `test` | Staging, promoted from `dev`    | Railway **test** env        |
| `main` | Default branch, mirrors `test`  | Not deployed                |

Workflow:

1. Branch from `dev` using `type/short-description` (for example `feat/survey-builder`).
2. Open a small pull request into `dev`. The PR title must be a Conventional Commit.
3. CI must pass before merge. Merging into `dev` deploys the development environment.
4. Promote by opening a pull request from `dev` into `test`. Merging deploys staging.

## CI/CD

- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request: commit
  message and PR title lint (commitlint), Prettier check, ESLint, type-check, unit tests and
  production build.
- [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on push to `dev` or
  `test`: it reruns the CI checks, then deploys with the Railway CLI. A failing check blocks
  the deployment.
- Migrations and the seed run as the Railway `web` service's pre-deploy command
  (`prisma migrate deploy && prisma db seed`). It connects to Postgres over Railway's private
  network, so the database is never exposed publicly, and a failed migration stops the new
  version from going live. The seed is idempotent: it only creates what is missing.

### Railway setup

One Railway project, `resource-directory`, with two environments. Each has its own
`web` service, `Postgres` database and `uploads` volume mounted at `/data`.

| Setting                   | Value                                                           |
| ------------------------- | --------------------------------------------------------------- |
| Build command             | `pnpm build` then copy static assets into the standalone output |
| Start command             | `node .next/standalone/server.js`                               |
| Pre-deploy command        | `prisma migrate deploy && prisma db seed`                       |
| Healthcheck               | `/`                                                             |
| `DATABASE_URL`            | `${{Postgres.DATABASE_URL}}` (private network)                  |
| `APP_URL`, `NEXTAUTH_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}`                            |
| `UPLOAD_DIR`              | `/data/uploads`                                                 |

The `web` service has no GitHub source connected, so GitHub Actions is the only path to a
deployment.

### Required GitHub secrets

Create two GitHub environments, `development` and `test`, each with:

| Name              | Kind     | Value                                                    |
| ----------------- | -------- | -------------------------------------------------------- |
| `RAILWAY_TOKEN`   | secret   | Railway project token scoped to the matching environment |
| `RAILWAY_SERVICE` | variable | `web`                                                    |

## Environment variables

Every variable is listed with a placeholder in [`.env.example`](.env.example). Copy it to
`.env` for local development. Secrets are never committed.

| Variable                     | Required          | Purpose                                                                        |
| ---------------------------- | ----------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`               | Yes               | PostgreSQL connection string                                                   |
| `NEXTAUTH_SECRET`            | Yes               | Signs session tokens. Generate with `openssl rand -base64 32`                  |
| `NEXTAUTH_URL`               | Yes               | Public URL of the app, used by NextAuth                                        |
| `APP_URL`                    | Yes               | Public URL used in email links                                                 |
| `SEED_ADMIN_EMAIL`           | For the seed      | Email of the first super admin                                                 |
| `SEED_ADMIN_PASSWORD`        | For the seed      | Password of the first super admin, at least 12 characters                      |
| `SEED_ADMIN_NAME`            | No                | Display name of the first super admin                                          |
| `UPLOAD_DIR`                 | No                | Where uploaded images are stored. Defaults to `./uploads`                      |
| `SMTP_HOST`                  | For email         | SMTP server. Without it, emails are logged in development and invitation links |
|                              |                   | are shown to the inviting admin instead                                        |
| `SMTP_PORT`                  | No                | Defaults to 587. Port 465 uses TLS                                             |
| `SMTP_USER`, `SMTP_PASSWORD` | For email         | SMTP credentials                                                               |
| `SMTP_FROM`                  | No                | Sender, for example `Resource Directory <no-reply@example.com>`                |
| `NEXT_PUBLIC_POSTHOG_KEY`    | For analytics     | PostHog project key, sent to the browser                                       |
| `NEXT_PUBLIC_POSTHOG_HOST`   | No                | PostHog ingestion host. Defaults to `https://us.i.posthog.com`                 |
| `POSTHOG_PROJECT_ID`         | For sessions stat | PostHog project id, server only                                                |
| `POSTHOG_PERSONAL_API_KEY`   | For sessions stat | PostHog personal API key with query read access, server only                   |
| `POSTHOG_API_HOST`           | No                | PostHog API host. Defaults to `https://us.posthog.com`                         |
| `GEOCODER_URL`               | No                | Geocoding endpoint. Defaults to OpenStreetMap Nominatim                        |
| `GEOCODER_USER_AGENT`        | No                | User agent sent to the geocoder, as Nominatim's usage policy asks              |

## Setup

Requirements: Node.js 22, pnpm 10 and PostgreSQL 15 or later.

```bash
pnpm install                 # also generates the Prisma client
cp .env.example .env         # then fill in DATABASE_URL, NEXTAUTH_SECRET and SEED_ADMIN_*
pnpm db:deploy               # apply migrations
pnpm db:seed                 # first admin, default survey, categories, sample resources
pnpm dev                     # http://localhost:3000, admin portal at /admin
```

The seed creates:

- a super admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`;
- the "Practice and Provider Information" survey with all 28 questions and its terms text, published as
  version 1;
- the five categories from the survey;
- 16 fictional sample practices (approved, with coordinates) and 2 pending responses, each
  with a stock photo from `public/images/samples`;
- 240 sample category-use events so the dashboard chart has data.

Running it again changes nothing that already exists.

## Scripts

| Script              | What it does                                |
| ------------------- | ------------------------------------------- |
| `pnpm dev`          | Start the dev server                        |
| `pnpm build`        | Production build                            |
| `pnpm lint`         | ESLint, zero warnings allowed               |
| `pnpm typecheck`    | Generate route types and run tsc            |
| `pnpm test`         | Unit tests with Vitest                      |
| `pnpm format`       | Format with Prettier                        |
| `pnpm format:check` | Check formatting                            |
| `pnpm db:migrate`   | Create and apply a migration in development |
| `pnpm db:deploy`    | Apply pending migrations                    |
| `pnpm db:seed`      | Run the idempotent seed                     |
| `pnpm db:studio`    | Open Prisma Studio                          |
| `pnpm icons`        | Regenerate the PWA icons in `public/icons`  |

### Tests

`pnpm test` runs the unit tests next to the code they cover (`*.test.ts`): answer
validation and cleaning, office hours and open-now logic, card field extraction, the daily
order seed, survey builder rules, and dashboard date ranges. CI runs them on every pull
request and before every deployment.

## Naming conventions

- File and folder names are kebab-case, enforced by `eslint-plugin-check-file`. Next.js
  reserved files (`page.tsx`, `layout.tsx`, `route.ts`) keep their names.
- Identifiers are camelCase; React components and types are PascalCase.
- TypeScript strict mode. `any` is a lint error and `@ts-ignore` is banned.
- Commits and PR titles follow Conventional Commits with a required scope, for example
  `feat(survey): add dynamic field builder`.

## Folder structure

```text
.
├── .github/workflows/        CI checks on pull requests; deploy to Railway on push to dev and test
├── prisma/
│   ├── schema.prisma         Data model: admins, invitations, notifications, surveys, versions,
│   │                         responses, resources, categories, analytics events, audit log
│   ├── migrations/           SQL migrations, including pg_trgm search indexes
│   ├── seed.ts               Idempotent seed: first admin, default survey, sample data
│   └── seed-data.ts          Fictional sample practices
├── prisma.config.ts          Prisma CLI configuration (schema, migrations, seed command)
├── public/
│   ├── icons/                PWA icons, including maskable ones
│   ├── images/               Default resource photo and sample practice photos (samples/)
│   └── sw.js                 Service worker: app shell, static assets, offline fallback
├── scripts/
│   └── generate-icons.ts     Builds the PWA icons from one SVG mark
└── src/
    ├── app/
    │   ├── (public)/         Home page (directory) and the public survey at /survey/[id]
    │   ├── admin/
    │   │   ├── (auth)/       Sign in and accept invitation pages
    │   │   └── (portal)/     Signed-in portal: dashboard, surveys, responses, resources,
    │   │                     admins, activity log. Each section has its server actions
    │   ├── api/
    │   │   ├── admin/        Admin-only APIs: notifications, resource edits with uploads
    │   │   ├── auth/         NextAuth route
    │   │   ├── events/       Category-use events from the home page
    │   │   ├── resources/    Public directory API
    │   │   ├── surveys/      Public survey submissions
    │   │   └── uploads/      Serves uploaded images
    │   ├── offline/          Offline fallback page, cached by the service worker
    │   ├── manifest.ts       Web app manifest
    │   └── layout.tsx        Root layout, fonts and metadata
    ├── components/
    │   ├── admin/            Admin portal pieces: navigation, tables, dialogs, review actions
    │   ├── analytics/        PostHog loader for the public site
    │   ├── dashboard/        Stat tiles, filters and the category chart
    │   ├── directory/        Cards, list rows, controls and the Read more drawer
    │   ├── layout/           Header, footer, logo and page container
    │   ├── pwa/              Service worker registration, install button, retry button
    │   ├── shared/           Empty state, pagination and answer display used everywhere
    │   ├── survey/           Public survey form and one control per field type
    │   ├── survey-builder/   Builder editors, field list with drag and drop, live preview
    │   └── ui/               shadcn/ui components
    ├── constants/            App name and colour, admin navigation, US states and time zones
    ├── generated/prisma/     Generated Prisma client (not committed)
    ├── hooks/                useGeolocation and useSurveyAnswers
    ├── lib/
    │   ├── admin/            Admin queries and changes: responses, resources, surveys, admins
    │   ├── analytics/        Event tracking, dashboard queries, date ranges, PostHog API
    │   ├── auth/             NextAuth options, sessions, passwords, role permissions
    │   ├── directory/        Directory search, daily order, distance, Read more sections
    │   ├── survey/           Survey definitions, validation, builder rules, versioning
    │   ├── audit.ts          Audit log writer
    │   ├── db.ts             Prisma client
    │   ├── email.ts          Nodemailer transport and email layout
    │   ├── geocode.ts        Address to coordinates at approval time
    │   ├── rate-limit.ts     Rate limiting stored in PostgreSQL
    │   └── uploads.ts        Image validation, resizing and storage
    ├── types/                NextAuth type extensions
    └── proxy.ts              Turns away signed-out requests to /admin and /api/admin
```

## Architecture decisions

### Daily random order

The default sort is random but stable for a whole day, so pagination never repeats or skips
a resource. Each resource is ordered by `md5(id || 'YYYY-MM-DD')` using the current UTC date.
The order changes at midnight UTC, needs no stored state, and works with `OFFSET`
pagination in one query.

### Geocoding and distance

Coordinates are looked up once, when a response is approved, from the street address with
OpenStreetMap Nominatim (falling back to city, state and ZIP). Editing a resource looks the
address up again only if it changed or the last lookup failed. If the lookup fails, the
resource is still published without coordinates. Admins see "Address not located" and can
correct the address. Sample data is seeded with coordinates.

Distance is calculated in SQL with the haversine formula, in miles, from the visitor's
position. The position comes from the browser's geolocation API, is rounded to three
decimal places (about 100 m) in the URL, and is never stored. Resources without coordinates
sort last when sorting by distance.

### Analytics source

PostHog runs on public pages only. It records page views, sessions, and a `category_used`
event whenever a visitor filters by a category, searches for one, or opens a resource in it.
The same three actions are also written to the app's own `AnalyticsEvent` table.

The dashboard reads from both:

- **The category chart reads the app's own table.** The data is always available, even
  without PostHog keys, is filtered by date with an index, and needs no third-party API call
  per page view.
- **The sessions tile reads the PostHog query API**, because only PostHog knows about
  sessions. The call is made on the server with `POSTHOG_PERSONAL_API_KEY`, which is never
  sent to the browser. Results are cached for five minutes. If PostHog is not configured or
  is unreachable, the tile says so and the rest of the dashboard still loads.

### Image storage

Uploaded images are checked on the server:

- maximum 2 MB;
- PNG, JPG or WEBP, confirmed by decoding the file, not by its name;
- then re-encoded as WebP, resized to at most 1600px wide and stripped of metadata such as
  GPS location.

They are stored under a random UUID name in `UPLOAD_DIR`, which on Railway is a persistent
volume mounted at `/data`, and served by `/api/uploads/[file]` with long-lived cache headers.
The file name pattern is checked before reading, so paths cannot escape the folder.

Sample practices from the seed use photos shipped in `public/images/samples` (stored as
`samples/<slug>.webp`), because Railway does not mount volumes during the pre-deploy step
where the seed runs. Resources without an image show `public/images/default-resource.webp`.
The sample photos are from Unsplash and used under the Unsplash License.

### Survey versioning

The builder edits a draft: the `SurveyField` and `FieldOption` rows. Publishing freezes the
draft into a new `SurveyVersion` whose `definition` column holds the complete survey as
JSON. Every response and resource points at the version it was submitted with, and answers
are stored by each field's stable `key`.

So editing or deleting a field never changes how older responses read:

- the Read more view, the admin detail view and the resource editor all render from the
  stored version;
- renaming a field or an option changes only its label, never its key or option value;
- the public form always uses the newest published version, so unpublished draft edits are
  never visible to the public.

### Field mapping to the home page card

Each field can be mapped to one part of the card in the builder ("Show on the home page
card as"). The default survey uses this mapping:

| Card part                    | Field                                              |
| ---------------------------- | -------------------------------------------------- |
| Title                        | Practice Name                                      |
| Subtitle                     | Provider Name                                      |
| Category badges              | Practice/Provider Category                         |
| Address                      | Street Address, City, State, ZIP Code              |
| Image                        | Image                                              |
| Phone, website               | Main Phone Number, Website                         |
| Opening hours and "Open now" | Office Hours start and end day and time, Time Zone |
| Ages served                  | Age/Age Range of Patients Served                   |
| Waiting time                 | Average Waiting Time                               |

Only fields of a suitable type can fill each part. For example, the card image must be an
image field and the title a short text field. Each part takes one field, except Description,
which can take several. Publishing requires a title.

Fields that are not mapped still appear in the Read more view, grouped under the survey's
section headings. When a response is approved, the mapped answers are copied into columns
on `Resource` so the directory can search, sort and filter them with indexes.

### Authentication and authorisation

NextAuth uses the credentials provider with JWT sessions (8 hours). Passwords are hashed
with bcrypt (cost 12), and sign-in is rate limited by IP.

Access is checked in two layers:

- **`src/proxy.ts`** turns away requests to `/admin` and `/api/admin` that have no valid
  session cookie.
- **Every admin page, server action and API route** loads the admin from the database. A
  disabled or deleted admin loses access immediately, even with an unexpired session.

Server actions are protected against cross-site requests by Next.js's origin check, and the
admin upload API checks the `Origin` header itself.

Roles:

- **Viewer**: read-only.
- **Admin**: also reviews responses, manages resources and edits surveys.
- **Super admin**: also invites and manages admins.

Safety rules: admins cannot delete themselves or change their own role, the last admin
cannot be deleted, and at least one active super admin must always remain.

### Invitations

An invitation link carries a 256-bit random token. Only its SHA-256 hash is stored. Links
expire after 72 hours and work once: accepting marks the invitation used with a conditional
update in the same transaction that creates the admin. The page tells the visitor whether a
link is expired, already used, revoked or invalid. Inviting the same email again revokes the
older link. If SMTP is not configured or sending fails, the inviting admin is shown the link
to share by hand.

### Spam protection and rate limits

The public survey has a hidden honeypot field and rejects forms sent less than three seconds
after loading. Both get a normal-looking success response so bots learn nothing.

Rate limits are stored in PostgreSQL, so they hold across instances:

| Endpoint           | Limit                    |
| ------------------ | ------------------------ |
| Survey submissions | 5 per 10 minutes per IP  |
| Sign in            | 10 per 15 minutes per IP |
| Accept invitation  | 10 per 15 minutes per IP |
| Directory API      | 60 per minute            |
| Analytics events   | 120 per minute           |

IP addresses are hashed before they are stored.

### Performance

- **Search:** a lower-cased `searchText` column with `pg_trgm` GIN indexes.
- **Directory:** each page loads in a fixed number of queries (count, ordered ids, resources
  with categories, survey versions), so there are no N+1 queries.
- **Admin tables:** paginated on the server, loading only the current page.
- **Rendering:** server components by default; client components only where there is
  interaction.

### PWA and caching

The service worker:

- caches the offline page and icons on install;
- serves build assets, icons and uploaded images cache-first, since their URLs change when
  their content does;
- loads public pages from the network and falls back to the offline page.

It never handles `/admin`, `/api` (except uploaded images) or any non-GET request, so admin
data is never cached. It is registered only in production builds.

### Responsive design

Layouts are mobile first, with fluid spacing and type (`clamp()`), and content sits in a
centred container capped at 1440px (1600px in the admin portal). On phones, tables become
stacked cards or scroll inside their own container, and the admin sidebar becomes a drawer
below 1024px. Every interactive control is at least 44px tall.

Tested in Chrome at 300, 360, 768, 1024, 1440, 1920 and 3000px wide on every public and
admin page, with no horizontal overflow. Check these widths before each release, in portrait
and landscape, and at 200% browser zoom.

### Assumptions

- All sample data is fictional. Addresses in the seed use real cities so distance sorting
  is meaningful, with made-up street numbers and practice names.
- Times are compared in each resource's own time zone for "Open now". Dates on the dashboard
  are whole UTC days.
- One response becomes at most one resource. Deleting a resource keeps the original response.
- Deleting a survey is a soft delete, so existing responses and resources stay readable.
