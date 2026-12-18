# Resource Directory

A Progressive Web App for browsing, searching and filtering a directory of approved resources,
with a dynamic public survey and an admin portal. Built with Next.js 16 (App Router),
PostgreSQL, Prisma, NextAuth, Nodemailer, PostHog, Tailwind CSS, shadcn/ui and Recharts.

> This README is updated as features land. Sections marked _TBD_ are filled in by later pull
> requests.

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
  message and PR title lint (commitlint), Prettier check, ESLint, type-check and production
  build.
- [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on push to `dev` or
  `test`: it reruns the CI checks, then deploys with the Railway CLI. A failing check blocks
  the deployment.
- Migrations run as the Railway `web` service's pre-deploy command
  (`prisma migrate deploy`). It connects to Postgres over Railway's private network, so the
  database is never exposed publicly, and a failed migration stops the new version from
  going live.

### Railway setup

One Railway project, `resource-directory`, with two environments. Each has its own
`web` service, `Postgres` database and `uploads` volume mounted at `/data`.

| Setting                   | Value                                                           |
| ------------------------- | --------------------------------------------------------------- |
| Build command             | `pnpm build` then copy static assets into the standalone output |
| Start command             | `node .next/standalone/server.js`                               |
| Pre-deploy command        | `prisma migrate deploy` (skipped until a schema exists)         |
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

## Setup

```bash
pnpm install
cp .env.example .env
pnpm dev
```

## Scripts

| Script              | What it does                     |
| ------------------- | -------------------------------- |
| `pnpm dev`          | Start the dev server             |
| `pnpm build`        | Production build                 |
| `pnpm lint`         | ESLint, zero warnings allowed    |
| `pnpm typecheck`    | Generate route types and run tsc |
| `pnpm format`       | Format with Prettier             |
| `pnpm format:check` | Check formatting                 |

## Naming conventions

- File and folder names are kebab-case, enforced by `eslint-plugin-check-file`. Next.js
  reserved files (`page.tsx`, `layout.tsx`, `route.ts`) keep their names.
- Identifiers are camelCase; React components and types are PascalCase.
- TypeScript strict mode. `any` is a lint error and `@ts-ignore` is banned.
- Commits and PR titles follow Conventional Commits with a required scope, for example
  `feat(survey): add dynamic field builder`.

## Folder structure

_TBD_

## Architecture decisions

_TBD_
