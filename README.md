# Job Application Tracker

Track job applications from saved to offer: status history, search and filters, archive and trash, and AI-drafted cover letters grounded in your own resume.

## Features

- **Applications**: company, role, status, applied date, salary, location, link, and notes. Edit everything on a detail page.
- **Pipeline view**: status summary, response rate, and applications this week. Filter by status, search, sort, and paginate.
- **History**: every status change is recorded on a timeline.
- **Archive and trash**: archive closed applications; deleted ones stay in the trash for 30 days with Undo and Restore.
- **AI cover letters** (opt-in): drafts from your resume and a pasted job description using Google Gemini.
- **Account controls**: change password, sign out everywhere, export all data as JSON, delete resume or account.

## Architecture

```
Browser ──► Next.js 16 (App Router, Server Components, Server Actions)
              │  proxy.ts         route protection (Auth.js session)
              │  app/(app)/*      signed-in pages: dashboard, applications/[id], settings
              │  lib/*-actions.ts server actions (validated with Zod, scoped by userId)
              │  lib/applications.ts  read queries
              ▼
           Prisma 7 ──► Neon PostgreSQL
              │
              └──► Gemini API (only with user consent) · Have I Been Pwned range API (password checks)
```

| Area | Where |
|---|---|
| Auth (credentials + optional Google/GitHub) | `auth.ts`, `lib/auth-actions.ts` |
| Validation shared by client and server | `lib/schemas.ts`, `lib/validation.ts` |
| Rate limiting (Postgres-backed) | `lib/rate-limit.ts` |
| Security headers / CSP | `next.config.ts` |
| Env validation at startup | `lib/env.ts`, `instrumentation.ts` |
| Requirements and roadmap | `docs/IMPROVEMENT_REQUIREMENTS.md` |

## Local setup

Requirements: Node.js 22+, a [Neon](https://neon.tech) project (use a **dev branch**, not production, for local work).

```bash
npm install
cp .env.example .env        # then fill in the values
npx auth secret             # writes AUTH_SECRET
npx prisma migrate deploy   # creates the tables
npm run dev                 # http://localhost:3000
```

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Neon pooled connection string |
| `DATABASE_URL_UNPOOLED` | Recommended | Direct connection for migrations |
| `AUTH_SECRET` | Yes | 32+ characters |
| `AUTH_URL` | Production, outside Vercel | Public URL of the app |
| `AUTH_GOOGLE_ID` / `_SECRET`, `AUTH_GITHUB_ID` / `_SECRET` | No | Set both of a pair to enable that sign-in |
| `GEMINI_API_KEY` | No | Enables AI cover letters. Use a paid tier for production data. |
| `RATE_LIMIT_*`, `HIBP_CHECK` | No | See `.env.example` |

The server refuses to start if required variables are missing or invalid, and lists what to fix.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` · `npm run typecheck` | Static checks |
| `npm test` | Unit tests (Vitest, no database needed) |
| `npm run test:e2e` | Playwright tests; **only** run when `TEST_DATABASE_URL` points at a non-production database |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` (dev branch only) |
| `npm run db:deploy` | Apply pending migrations |

## Database migrations

Schema changes go through Prisma Migrate. See [docs/DATABASE_MIGRATIONS.md](docs/DATABASE_MIGRATIONS.md). Don't use `prisma db push` on shared databases.

## Deployment

1. Create the production environment variables in your host's secret manager (never commit `.env`).
2. Run `npm run db:deploy` as part of the release, before the new version takes traffic.
3. Set `AUTH_URL` unless hosting on Vercel.

### Backups and recovery

- Enable Neon point-in-time restore with at least 7 days of history on the production branch.
- To recover: in the Neon console, create a branch from a point in time before the incident, verify the data, then point `DATABASE_URL` at it (or restore the production branch).
- Rehearse the restore once a quarter. Targets: data loss of at most 24 hours (RPO), back online within 4 hours (RTO).

## Troubleshooting

| Symptom | Fix |
|---|---|
| Server won't start: "Invalid environment configuration" | Fix the variables it lists; see `.env.example`. |
| "AI drafting is temporarily unavailable" | Check `GEMINI_API_KEY` and the server log for the reference code shown. |
| Any error with a "Reference: XXXX" code | Search the server logs for that code; the full error is logged there. |

See also [SECURITY.md](SECURITY.md) and [CONTRIBUTING.md](CONTRIBUTING.md).
