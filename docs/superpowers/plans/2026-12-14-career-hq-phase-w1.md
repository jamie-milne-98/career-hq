# Career HQ Phase W1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deploy Career HQ as an installable web app on Jamie's iPhone and Mac, behind Cloudflare Access. It holds Work data only: a Today screen, a job pipeline fed by Job Scan, quick logging, checkpoints and cadence seeded from the Quant Portfolio & Job Plan, and an MCP endpoint that Claude can call.

**Architecture:** One Cloudflare Worker (Hono) serves three things:

- the Vite-built React PWA, as static assets;
- `/api` for the app, and `/ingest` for machines;
- a stateless MCP endpoint at `/mcp`, built with `createMcpHandler` from `agents/mcp/server`.

Cloudflare Access protects the whole `workers.dev` hostname. The Worker also verifies the Access JWT itself and maps each caller to one or more scopes: `app`, `ingest` or `mcp`. D1 (`career-db`) stores everything, through plain SQL migrations and a small repository layer. Zod schemas in `packages/shared` define every payload once.

**Tech Stack:**

- Runtime and tooling: Node 24 LTS, pnpm workspaces, TypeScript (strict), Wrangler 4.
- Worker: Hono, Cloudflare D1, `jose`, `agents` and `@modelcontextprotocol/server`, Zod (the major version that `@modelcontextprotocol/server` expects).
- Scripts: `csv-parse`, `tsx`.
- App: React, Vite, React Router, TanStack Query, Tailwind CSS, `vite-plugin-pwa`, `idb`.
- Tests: Vitest, `@cloudflare/vitest-pool-workers`, Testing Library, `fake-indexeddb`, Playwright.

Everything above is free; nothing in this plan needs a paid plan.

**Spec:** `docs/superpowers/specs/2026-12-10-life-and-work-design.md` (the "Life tracker build plan" doc, exported as Markdown).

This plan implements Phase W1 only:

- Career HQ's Today screen, pipeline and quick log
- Access and service tokens
- Ingest for jobs and entries, plus the Job Scan push
- The 8 Work MCP tools
- The seed from the plan

Not in W1:

- The 30-minute GitHub cron, with `repo_status`, `data_jobs` and `portfolio_pages`
- `/learn` and `course_progress`
- Source status lights, which turn red after two missed runs
- The Gmail sync and Work review scheduled tasks

All of those arrive in W2. Nothing from My Odyssey is in scope.

## Global Constraints

- **Work only.** Entry kinds are exactly `networking`, `recruiter`, `interview_practice`, `project`, `course` and `note`. Anything else is refused by the API, ingest, MCP and the database. This repo holds no Life data (sleep, training, food, mood, habits, FRM or Claude-exam revision, music) and never calls or links to My Odyssey. Certification status and dates for the CV are the one agreed overlap, and they arrive in W2.
- **Free only.** Use Workers Free, D1 Free, Access on the Zero Trust free plan, and the `workers.dev` hostname. No R2, no Workers Paid, no custom domain, no paid API. Per request, budget about 10 ms of CPU and at most 50 subrequests. No cron trigger in W1.
- **Platform.** Node 24 LTS or newer on an Intel Mac (darwin-x64). No dependency that needs native compilation.
- **Workspaces.** pnpm packages are `apps/worker` (`@career/worker`), `apps/web` (`@career/web`), `packages/shared` (`@career/shared`) and `scripts` (`@career/scripts`). Root `pnpm test` runs every package's tests; root `pnpm typecheck` runs `tsc --noEmit` in every package.
- **Types and validation.** TypeScript `strict: true`. Every request body and MCP tool input is validated with a Zod schema exported from `@career/shared`.
- **Time.**
  - Timestamps are UTC ISO 8601 strings.
  - A `day` is `YYYY-MM-DD` in `Europe/London`. It is computed with `londonDay` at write time and stored.
  - Weeks start on Monday.
  - Never use `Date#getDate()` for days.
- **Idempotent writes.**
  - Entries dedupe on `idempotency_key`.
  - Jobs upsert on `job_id`.
  - Reviews upsert on `(day, kind)`.
  - Seeds upsert on natural keys.
- **Source.** `source` comes from the caller, never from the body:
  - `app` for Jamie in the app;
  - the service token's label (`job-scan`) for ingest;
  - `claude` for MCP;
  - `seed` for the seed.
- **Auth.** Cloudflare Access sits in front of everything.
  - The Worker verifies `Cf-Access-Jwt-Assertion` with `jose`:
    - keys from `createRemoteJWKSet` on `https://${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`;
    - issuer `https://${ACCESS_TEAM_DOMAIN}`;
    - audience `ACCESS_AUD`;
    - algorithm `RS256`.
  - A token whose `email` equals `ALLOWED_EMAIL` (compared case-insensitively) is Jamie, with scope `app`.
  - A token whose `common_name` is a key of `SERVICE_TOKENS` is that service, with the scopes listed there.
  - Each route needs a scope: `/api/*` needs `app`, `/ingest/*` needs `ingest`, `/mcp` needs `mcp`, and `/health` needs none.
  - Error responses:
    - missing config → `503 { "error": "not_configured" }`;
    - no token, or a token that fails verification → `401 { "error": "unauthorised" }`;
    - a valid token with no matching principal, or the wrong scope → `403 { "error": "forbidden" }`.
- **Environments.** `ENVIRONMENT` is `development` locally and `production` when deployed. Only in development does the header `X-Dev-Principal: human | claude | job-scan` stand in for Access.
- **Secrets.** Set secrets only through `wrangler secret put` and `.dev.vars` (gitignored). Never log tokens, JWTs, cookies or request bodies, and never return them in errors or tool output.
- **Response headers.** Worker responses carry `Cache-Control: private, no-store`, `X-Robots-Tag: noindex` and `X-Frame-Options: DENY`. Static assets get the last two from `apps/web/public/_headers`.
- **UI copy.** British English, sentence case, no emoji.
- **Check APIs first.** These packages change quickly. Before writing code against any of them, check their current APIs with Context7:
  - `agents`, and `@modelcontextprotocol/server` and its client package;
  - `jose` and `hono`;
  - `vite-plugin-pwa`;
  - `@cloudflare/vitest-pool-workers`;
  - Wrangler's assets and preview-URL settings.

## Review Focus

1. **Job Scan overwriting the phone.** Jamie ticks Applied on the phone, then runs a Job Scan push whose tracker still says Should Apply. The job must stay Applied. Pinned in Task 2 (`upsertJobs` never moves a status backwards) and Task 5 (ingest).
2. **History counted as this week.** The first push carries about 200 tracker rows, some applied weeks ago. None of them may count as this week's applications or show as follow-ups due. Pinned in Task 2 (inserts write no job event) and Task 4 (Today counts).
3. **Signed out inside the Home Screen app.** When the Access cookie expires, API calls come back as an opaque redirect or a network error. The app must show a sign-in screen and keep queued writes. Navigations must reach the network, so that Access can sign Jamie in again. Pinned in Task 7 (API client, outbox, router and service-worker options).
4. **Life data in the Work app.** A `sleep`, `gym`, `mood` or `frm` entry must be refused everywhere:
   - by the API and ingest, with 400;
   - by MCP, with an error;
   - by D1, with a constraint failure.

   Pinned in Task 2 (schema and CHECK) and Tasks 4 to 6.
5. **Day and week boundaries.** Two cases must count for the right day and week: an entry at 23:30 London time, and an application at 00:30 BST on a Monday. They must hold in winter, in summer and on the clock-change days (28 Mar 2027 and 31 Oct 2027). Pinned in Task 1 (helpers) and Task 4 (Today and week queries).

---

## File Structure

```
career-hq/
├── package.json                    root scripts: test, typecheck, build, seed:local, seed:remote, push:jobs
├── pnpm-workspace.yaml             apps/*, packages/*, scripts
├── tsconfig.base.json
├── .gitignore                      node_modules, dist, .wrangler, .dev.vars, seed/out.sql
├── CLAUDE.md                       commands, constraints, do-not-touch rules
├── .claude/settings.json           Stop hook; deny edits to applied migrations
├── packages/shared/
│   ├── src/time.ts                 londonDay, weekStart, addDays, daysBetween
│   ├── src/schemas.ts              Zod schemas, STATUS_RANK, view types
│   ├── src/index.ts
│   └── test/time.test.ts, test/schemas.test.ts
├── apps/worker/
│   ├── wrangler.jsonc              DB (career-db), assets ../web/dist, vars
│   ├── .dev.vars.example           committed development values (copied to .dev.vars)
│   ├── migrations/0001_init.sql    the 8 W1 tables
│   ├── src/index.ts                Worker export: fetch → createApp(prodDeps)
│   ├── src/app.ts                  createApp(deps): the Hono app
│   ├── src/env.ts                  Env, AppDeps, Principal, Scope
│   ├── src/auth/access.ts          verifyAccessJwt, principalFrom, requireScope, sourceOf
│   ├── src/db/                     entries, jobs, projects, reviews, syncRuns, today, week, search
│   ├── src/routes/                 api.ts, ingest.ts, mcp.ts
│   ├── src/mcp/server.ts           createCareerServer
│   └── test/                       *.test.ts, helpers.ts
├── apps/web/
│   ├── index.html, vite.config.ts, pwa.config.ts
│   ├── public/icons/, public/_headers
│   ├── src/main.tsx, src/router.tsx
│   ├── src/lib/                    api.ts, outbox.ts, keys.ts
│   ├── src/routes/                 Today.tsx, Pipeline.tsx, Log.tsx, SignedOut.tsx
│   ├── src/components/             Card.tsx, EmptyState.tsx, QuickLogSheet.tsx, TabBar.tsx
│   ├── src/**/*.test.ts(x), pwa.config.test.ts
│   └── e2e/smoke.spec.ts
├── scripts/                        @career/scripts
│   ├── tracker.ts                  parseTracker, normaliseStatus
│   ├── push-jobs.ts                posts tracker rows to /ingest/jobs
│   ├── seed.ts                     buildSeedSql (pure, no Node imports)
│   ├── seed-plan.ts                CLI: seed/plan.json → seed/out.sql
│   └── test/                       tracker.test.ts, fixtures/tracker.csv
├── seed/plan.json
└── docs/
    ├── setup-notes.md              D1 id, hostname, AUD tag, token labels and expiry dates (never secrets)
    └── superpowers/{specs,plans}/
```

---

### Task 1: Scaffold the monorepo and London-day helpers

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `CLAUDE.md`, `.claude/settings.json`
- Create: `packages/shared/{package.json,tsconfig.json,src/time.ts,src/index.ts}`
- Create: `apps/worker/{package.json,tsconfig.json,wrangler.jsonc,vitest.config.ts,.dev.vars.example,src/index.ts,src/app.ts,src/env.ts}`
- Create: `apps/web` from the Vite React TypeScript template; `scripts/package.json`
- Test: `packages/shared/test/time.test.ts`, `apps/worker/test/health.test.ts`

**Interfaces:**
- Produces, exported from `@career/shared`:
  - `londonDay(ts: string | Date): string`
  - `weekStart(day: string): string`, which returns that week's Monday
  - `addDays(day: string, n: number): string`
  - `daysBetween(from: string, to: string): number`, in calendar days, `to − from`
- Produces `Env` in `apps/worker/src/env.ts`:
  - `DB: D1Database`
  - `ASSETS: Fetcher`
  - `ENVIRONMENT: 'development' | 'production'`
  - `ACCESS_TEAM_DOMAIN: string`
  - `ACCESS_AUD: string`
  - `ALLOWED_EMAIL: string`
  - `SERVICE_TOKENS: string`
  - `MCP_BEARER_SHA256?: string`
- Produces `AppDeps = { getAccessKey: (env: Env) => JWTVerifyGetKey; now: () => Date }`.
- Produces `createApp(deps: AppDeps): Hono<{ Bindings: Env }>` in `apps/worker/src/app.ts`, with `GET /health` returning `200 { "ok": true }`.
- `src/index.ts` exports `{ fetch }` from `createApp`, with:
  - `getAccessKey` built on `createRemoteJWKSet`, one per isolate;
  - `now = () => new Date()`.

- [ ] **Step 1: Write the failing tests**

```ts
// packages/shared/test/time.test.ts
import { describe, it, expect } from 'vitest';
import { londonDay, weekStart, addDays, daysBetween } from '../src/time';

describe('londonDay', () => {
  it('uses GMT in winter', () => expect(londonDay('2026-12-10T23:30:00Z')).toBe('2026-12-10'));
  it('uses BST in summer', () => expect(londonDay('2027-06-01T23:30:00Z')).toBe('2027-06-02'));
  it('handles the spring switch', () => {
    expect(londonDay('2027-03-27T23:59:00Z')).toBe('2027-03-27');
    expect(londonDay('2027-03-28T00:30:00Z')).toBe('2027-03-28');
  });
  it('handles the autumn switch', () => {
    expect(londonDay('2027-10-30T23:30:00Z')).toBe('2027-10-31');
    expect(londonDay('2027-10-31T23:30:00Z')).toBe('2027-10-31');
  });
});

describe('weekStart, addDays and daysBetween', () => {
  it('returns the Monday', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
  });
  it('crosses month and year ends', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));
  it('counts calendar days', () => expect(daysBetween('2026-12-14', '2027-01-03')).toBe(20));
});
```

```ts
// apps/worker/test/health.test.ts
import { SELF } from 'cloudflare:test';
import { it, expect } from 'vitest';
it('answers /health', async () => {
  const res = await SELF.fetch('https://career.test/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test`
Expected: FAIL (`Cannot find module '../src/time'`, and there is no `/health` route yet).

- [ ] **Step 3: Implement the helpers and the Worker skeleton**

**Helpers.**
- `londonDay` formats with `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })`.
- `weekStart`, `addDays` and `daysBetween` work on calendar dates only, using UTC arithmetic on `YYYY-MM-DD`.

**`wrangler.jsonc`.** Use one config with no Wrangler environments: environments don't inherit bindings. It sets:
- name `career-hq`;
- D1 binding `DB` to `career-db`, using the id that Prompt 0 recorded in `docs/setup-notes.md`, with `migrations_dir: "migrations"`;
- assets from `../web/dist` with binding `ASSETS` and single-page-application fallback;
- the Worker runs first for `/api/*`, `/ingest/*`, `/mcp` and `/health`, so the fallback never answers a browser navigation to a server route (check the option's current name);
- `workers.dev` on and preview URLs off;
- vars `ENVIRONMENT = "production"`, `ACCESS_TEAM_DOMAIN` (Jamie's team domain, the same one My Odyssey uses) and `ACCESS_AUD = "set-in-task-9"`.

**Development values.** `.dev.vars.example` (committed, and copied to `.dev.vars`) holds:

```
ENVIRONMENT=development
ACCESS_TEAM_DOMAIN=dev.invalid
ACCESS_AUD=dev
ALLOWED_EMAIL=dev@example.com
SERVICE_TOKENS={}
```

**Tests.** Configure `@cloudflare/vitest-pool-workers` with the same development bindings.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test`
Expected: PASS (7 tests in shared, 1 in worker).

- [ ] **Step 5: Write CLAUDE.md and the Stop hook**

CLAUDE.md lists:
- **Commands:** `pnpm test`, `pnpm typecheck`, `pnpm --filter @career/worker dev`, `pnpm --filter @career/web dev`, `pnpm build`, and the deploy commands from Task 9.
- **The Global Constraints above**, verbatim.
- **Do-not-touch rules:**
  - Applied migrations are immutable: add a new numbered file instead.
  - Never commit `.dev.vars`.
  - Never add a Life feature, Life data or a call to My Odyssey.
  - Never add a route without `requireScope`, apart from `/health`.

`.claude/settings.json` gets a Stop hook whose command is `pnpm -s typecheck && pnpm -s test`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Career HQ monorepo with London-day helpers"
```

---

### Task 2: Database schema, shared schemas and repository

**Files:**
- Create: `apps/worker/migrations/0001_init.sql`
- Create: `packages/shared/src/schemas.ts`
- Create: `apps/worker/src/db/{entries,jobs,projects,reviews,syncRuns}.ts`
- Modify: `apps/worker/vitest.config.ts` (apply migrations before tests with `readD1Migrations` and `applyD1Migrations`)
- Test: `apps/worker/test/db.test.ts`, `packages/shared/test/schemas.test.ts`

**Interfaces:**
- Consumes: `londonDay`, `addDays` (Task 1).
- Produces these schemas, each with `export type X = z.infer<typeof X>`:
  - `Day`.
  - `WorkKind`: the six kinds from Global Constraints.
  - `EntryInput`:
    - `kind: WorkKind`
    - `value?`: number ≥ 0
    - `unit?`: `'min' | 'count'`
    - `text?`: string, up to 2000 characters
    - `ts?`: ISO datetime
    - `tags?`: up to 10 strings of up to 40 characters
    - `idempotencyKey?`: string of 8 to 100 characters
  - `JobStatus`: `'new' | 'should_apply' | 'should_not_apply' | 'applied' | 'interview' | 'offer' | 'rejected'`.
  - `STATUS_RANK: Record<JobStatus, number>`:

    | Status | Rank |
    | --- | --- |
    | `new` | 0 |
    | `should_apply`, `should_not_apply` | 1 |
    | `applied` | 2 |
    | `interview` | 3 |
    | `offer` | 4 |
    | `rejected` | 5 |
  - `JobRowInput`:
    - `jobId`: string of 1 to 64 characters
    - `company`, `role`: strings of 1 to 200 characters
    - `location?`
    - `score?`: number
    - `verdict?`: string, up to 100 characters
    - `status: JobStatus`
    - `screenVerdict?`
    - `screenScore?`, `screenAts?`: numbers
    - `url?`: URL
    - `tailoredPdf?`: string, up to 200 characters
    - `assessedOn?: Day`
  - `JobStatusChange = { status: JobStatus; at?: ISO datetime; channel?: string(..60); followUpOn?: Day }`.
  - `ReviewFields`, every field optional:
    - `wins`, `blockers`: up to 5 strings of up to 300 characters
    - `nextTop3`: up to 3 strings of up to 200 characters
    - `notes`, `aiSummary`: strings of up to 5000 characters
  - `ReviewInput = { day: Day; kind: 'weekly' | 'monthly'; fields: ReviewFields }`.
  - `CadenceMetric`: `'applications' | 'networking' | 'recruiter' | 'interview_practice'`.
- Produces the repository. Every function takes `db: D1Database` first; a function that writes a timestamp takes `now: Date` last.
  - `insertEntry(db, e: EntryInput, source: string, now: Date): Promise<{ id: string; created: boolean }>`
  - `upsertJobs(db, rows: JobRowInput[], source: string, now: Date): Promise<{ inserted: number; updated: number; statusChanges: number; heldBack: number }>`
  - `setJobStatus(db, jobId: string, change: JobStatusChange, source: string, now: Date): Promise<{ found: boolean; changed: boolean }>`
  - `listJobs(db, status?: JobStatus): Promise<JobView[]>`
    - `JobView = { jobId; company; role; location?; score?; status: JobStatus; url?; followUpOn?; appliedAt?; tailoredPdf? }`
    - newest `updated_at` first, at most 200
  - `listProjects(db): Promise<ProjectView[]>`
    - `ProjectView = { name: string; position: number; weeks: string; stage: 'planned' | 'active' | 'shipped'; repo?: string; shippedAt?: string }`
    - ordered by `position`
  - `addReview(db, r: ReviewInput, source: string, now: Date): Promise<{ id: string }>`, which replaces the review for the same day and kind
  - `recordSyncRun(db, run: { source: string; kind: string; ok: boolean; rows: number; error?: string; raw?: string }, now: Date): Promise<void>`

**The migration creates exactly these 8 tables.** Every table that has rows from a caller carries `source`. IDs come from `crypto.randomUUID()`.

| Table | Columns | Keys and checks |
| --- | --- | --- |
| `entries` | `id`, `ts`, `day`, `kind`, `value`, `unit`, `text`, `tags` (JSON), `source`, `idempotency_key`, `created_at` | `kind` CHECK in the six Work kinds; `idempotency_key` UNIQUE; index on `day` |
| `jobs` | `job_id`, `company`, `role`, `location`, `score`, `verdict`, `status`, `screen_verdict`, `screen_score`, `screen_ats`, `url`, `tailored_pdf`, `assessed_on`, `applied_at`, `interview_at`, `follow_up_on`, `channel`, `source`, `created_at`, `updated_at` | primary key `job_id`; `status` CHECK in the seven; index on `status` |
| `job_events` | `id`, `job_id`, `from_status`, `to_status`, `at`, `day`, `source` | `job_id` references `jobs`; index on `(to_status, day)` |
| `projects` | `id`, `name`, `position`, `weeks`, `stage`, `repo`, `shipped_at` | `name` UNIQUE; `stage` CHECK planned, active or shipped |
| `milestones` | `id`, `date`, `label`, `criteria` | UNIQUE `(date, label)` |
| `weekly_targets` | `week_start`, `metric`, `target` | primary key `(week_start, metric)`; `metric` CHECK in the four cadence metrics |
| `reviews` | `id`, `day`, `kind`, `fields` (JSON), `source`, `created_at`, `updated_at` | `kind` CHECK weekly or monthly; UNIQUE `(day, kind)` |
| `sync_runs` | `id`, `source`, `kind`, `ok`, `rows`, `error`, `raw`, `at` | |

**`upsertJobs` rules.**
- Read the current statuses for the batch's ids in one query, then write everything in one `db.batch()`.
- **New job:** insert it with its status. Write **no** job event, and leave `applied_at` and `follow_up_on` null.
- **Existing job:** always update every other field. Change the status only when either:
  - `STATUS_RANK[incoming] > STATUS_RANK[current]`, or
  - both statuses are rank 1 and differ (Job Scan re-scoring a job).
- An incoming status of lower rank keeps the current status and counts in `heldBack`.
- **Each status change** writes a `job_events` row with `at` = now and `day` = `londonDay(now)`. A change to `applied` also sets `applied_at` and sets `follow_up_on` to 7 days after the event's day. A change to `interview` sets `interview_at`.

**`setJobStatus` rules.**
- A change from Jamie or Claude always applies. It may move a job backwards, for example to fix a mistake.
- It has the same event and date side effects as `upsertJobs`, with these differences:
  - `at` defaults to now, and the event's `day` is `londonDay(at)`;
  - `followUpOn` replaces the 7-day default.
- An unknown `jobId` returns `{ found: false, changed: false }`.
- An unchanged status returns `{ found: true, changed: false }` and writes no event.

**`recordSyncRun` rules.** Store `raw` cut to 100,000 characters. In the same batch, set `raw = NULL` on runs older than 30 days.

- [ ] **Step 1: Write the failing tests**

```ts
// apps/worker/test/db.test.ts (excerpt: write all eight)
import { env } from 'cloudflare:test';
import { it, expect } from 'vitest';
import { insertEntry } from '../src/db/entries';
import { upsertJobs, setJobStatus } from '../src/db/jobs';

const now = new Date('2026-12-14T09:00:00Z');
const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;
const row = { jobId: '4495564073', company: 'Acme Capital', role: 'Quant Researcher', status: 'should_apply' as const };

it('ignores a duplicate idempotency key', async () => {
  const e = { kind: 'networking' as const, text: 'Messaged a PM', idempotencyKey: 'key-00000001' };
  expect((await insertEntry(env.DB, e, 'app', now)).created).toBe(true);
  expect((await insertEntry(env.DB, e, 'app', now)).created).toBe(false);
  expect(await count('SELECT COUNT(*) AS n FROM entries')).toBe(1);
});

it('refuses a Life kind at the database', async () => {
  await expect(env.DB.prepare(
    "INSERT INTO entries (id, ts, day, kind, source, created_at) VALUES ('x', '2026-12-14T09:00:00Z', '2026-12-14', 'sleep', 'app', '2026-12-14T09:00:00Z')",
  ).run()).rejects.toThrow();
});

it('inserts history without events', async () => {
  await upsertJobs(env.DB, [{ ...row, status: 'applied' }], 'job-scan', now);
  expect(await count('SELECT COUNT(*) AS n FROM job_events')).toBe(0);
  expect(await count('SELECT COUNT(*) AS n FROM jobs WHERE applied_at IS NULL AND follow_up_on IS NULL')).toBe(1);
});

it('never moves a job backwards on upsert', async () => {
  await upsertJobs(env.DB, [row], 'job-scan', now);
  await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now);
  expect((await upsertJobs(env.DB, [row], 'job-scan', now)).heldBack).toBe(1);
  expect((await env.DB.prepare('SELECT status FROM jobs').first<{ status: string }>())!.status).toBe('applied');
  expect(await count('SELECT COUNT(*) AS n FROM job_events')).toBe(1);
});

it('logs one event per real change and sets the follow-up', async () => {
  await upsertJobs(env.DB, [row], 'job-scan', now);
  expect((await upsertJobs(env.DB, [row], 'job-scan', now)).statusChanges).toBe(0);
  expect((await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now)).changed).toBe(true);
  expect((await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now)).changed).toBe(false);
  expect(await count("SELECT COUNT(*) AS n FROM job_events WHERE to_status = 'applied'")).toBe(1);
  expect((await env.DB.prepare('SELECT follow_up_on AS f FROM jobs').first<{ f: string }>())!.f).toBe('2026-12-21');
});
```

Write the other three as well:
- `stores the London day of an entry`: `ts` `2027-06-01T23:30:00Z` gives `day` `2027-06-02`.
- `replaces a review for the same day and kind`: two `addReview` calls leave one row.
- `clears raw payloads older than 30 days`: a run recorded 31 days ago, then one now, leaves the old `raw` null and the new one kept.

`packages/shared/test/schemas.test.ts` has three checks:
- `EntryInput.safeParse({ kind: 'sleep' }).success` is `false`;
- `JobRowInput.safeParse({ ...valid, status: 'Applied' }).success` is `false`;
- `ReviewInput.safeParse({ day: '2026-12-20', kind: 'daily', fields: {} }).success` is `false`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test`
Expected: FAIL (missing modules and tables).

- [ ] **Step 3: Write `0001_init.sql`, the schemas and the repository functions**

Use `INSERT ... ON CONFLICT ... DO UPDATE` for upserts. For entries, use `INSERT OR IGNORE` and check `changes()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Lock the applied migration and commit**

Add `"permissions": { "deny": ["Edit(apps/worker/migrations/0001_init.sql)"] }` to `.claude/settings.json`.

```bash
git add -A
git commit -m "feat(db): add W1 schema, shared schemas and repository"
```

---

### Task 3: Access check and scopes

**Files:**
- Create: `apps/worker/src/auth/access.ts`, `apps/worker/test/helpers.ts`
- Modify: `apps/worker/src/env.ts` (add `Scope`, `Principal`), `apps/worker/src/app.ts` (response-headers middleware)
- Test: `apps/worker/test/access.test.ts`

**Interfaces:**
- Consumes: `Env`, `AppDeps` (Task 1).
- Produces these types:
  - `type Scope = 'app' | 'ingest' | 'mcp'`
  - `type Principal = { kind: 'human'; email: string; scopes: Scope[] } | { kind: 'service'; label: string; scopes: Scope[] }`
- Produces `verifyAccessJwt(token: string, opts: { teamDomain: string; aud: string; getKey: JWTVerifyGetKey }): Promise<AccessClaims | null>`.
  - `AccessClaims = { email?: string; common_name?: string; sub?: string }`.
  - It returns null on any failure: signature, `iss`, `aud`, `exp` or algorithm.
- Produces `principalFrom(claims: AccessClaims, env: Env): Principal | null`. `SERVICE_TOKENS` is JSON of the form `{ "<client id>": { "label": string, "scopes": Scope[] } }`.
- Produces `requireScope(scope: Scope, deps: AppDeps): MiddlewareHandler<{ Bindings: Env; Variables: { principal: Principal } }>`. It checks, in order:
  1. Config is present (`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `ALLOWED_EMAIL`); otherwise 503.
  2. In development only, the `X-Dev-Principal` header.
  3. The JWT. A missing or invalid token gives 401, and no principal gives 403.
  4. For `scope === 'mcp'` only, the bearer fallback, when `MCP_BEARER_SHA256` is set.
  5. Otherwise 401. A principal without the scope gives 403.
- The dev principals:

  | `X-Dev-Principal` | Principal |
  | --- | --- |
  | `human` | `{ kind: 'human', email: env.ALLOWED_EMAIL, scopes: ['app'] }` |
  | `claude` | `{ kind: 'service', label: 'claude', scopes: ['mcp'] }` |
  | `job-scan` | `{ kind: 'service', label: 'job-scan', scopes: ['ingest'] }` |
- The bearer fallback accepts `Authorization: Bearer <t>` when the hex SHA-256 of `t` equals `MCP_BEARER_SHA256`, compared in constant time. That gives `{ kind: 'service', label: 'claude', scopes: ['mcp'] }`. It is only used if Task 9's connector check fails and `/mcp` is moved outside Access.
- Produces `sourceOf(p: Principal): string`, which returns `app` for Jamie and the label for a service.
- Test helpers in `test/helpers.ts`:
  - `makeAccessKeys(): Promise<{ getKey: JWTVerifyGetKey; sign: (claims: Record<string, unknown>, opts?: { aud?: string; iss?: string; expiresIn?: string }) => Promise<string> }>` uses an RS256 pair from `generateKeyPair` and `createLocalJWKSet`. By default it signs with issuer `https://team.cloudflareaccess.com`, audience `aud-test` and a 5-minute expiry.
  - `prodEnv(overrides?: Partial<Env>): Env` returns:
    - `ENVIRONMENT: 'production'`
    - `ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com'`
    - `ACCESS_AUD: 'aud-test'`
    - `ALLOWED_EMAIL: 'jamie@example.com'`
    - `SERVICE_TOKENS: '{"claude-id.access":{"label":"claude","scopes":["mcp"]},"jobscan-id.access":{"label":"job-scan","scopes":["ingest"]}}'`
  - `asJamie(path: string, init?: RequestInit): Promise<Response>` calls `SELF.fetch` with `X-Dev-Principal: human` and a JSON content type, against the development bindings.
  - `count(sql: string): Promise<number>` runs a `SELECT COUNT(*) AS n ...` query against `env.DB`. Later test files import it, instead of defining their own.

- [ ] **Step 1: Write the failing tests**

```ts
// apps/worker/test/access.test.ts (excerpt: write all eleven)
import { Hono } from 'hono';
import { it, expect, vi, beforeAll } from 'vitest';
import { requireScope } from '../src/auth/access';
import { makeAccessKeys, prodEnv } from './helpers';

let keys: Awaited<ReturnType<typeof makeAccessKeys>>;
let app: Hono<any>;
beforeAll(async () => {
  keys = await makeAccessKeys();
  const deps = { getAccessKey: () => keys.getKey, now: () => new Date() };
  app = new Hono()
    .get('/a', requireScope('app', deps), (c) => c.json(c.get('principal')))
    .post('/i', requireScope('ingest', deps), (c) => c.json(c.get('principal')))
    .post('/mcp', requireScope('mcp', deps), (c) => c.json(c.get('principal')));
});
const jwt = (t: string) => ({ headers: { 'Cf-Access-Jwt-Assertion': t } });

it("accepts Jamie's token for the app", async () => {
  const res = await app.request('/a', jwt(await keys.sign({ email: 'Jamie@Example.com' })), prodEnv());
  expect(res.status).toBe(200);
  expect((await res.json()).kind).toBe('human');
});

it('refuses a wrong audience', async () => {
  const t = await keys.sign({ email: 'jamie@example.com' }, { aud: 'other' });
  expect((await app.request('/a', jwt(t), prodEnv())).status).toBe(401);
});

it('maps a service token to its scopes', async () => {
  const t = await keys.sign({ common_name: 'claude-id.access', sub: '' });
  expect((await app.request('/mcp', { method: 'POST', ...jwt(t) }, prodEnv())).status).toBe(200);
  expect((await app.request('/i', { method: 'POST', ...jwt(t) }, prodEnv())).status).toBe(403);
});

it('refuses the dev header in production', async () => {
  const res = await app.request('/a', { headers: { 'X-Dev-Principal': 'human' } }, prodEnv());
  expect(res.status).toBe(401);
});

it('never logs a token', async () => {
  const spies = (['log', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m));
  const t = await keys.sign({ email: 'jamie@example.com' }, { aud: 'other' });
  await app.request('/a', jwt(t), prodEnv());
  expect(spies.flatMap((s) => s.mock.calls).flat().join(' ')).not.toContain(t.slice(0, 40));
});
```

Write the other six as well:
- Another email gives 403.
- An expired token gives 401.
- An unknown `common_name` gives 403.
- `X-Dev-Principal: job-scan` on `/i` with `ENVIRONMENT: 'development'` gives 200.
- A missing `ALLOWED_EMAIL` gives 503 `not_configured`.
- The bearer fallback, checked four ways:
  - with no `MCP_BEARER_SHA256`, a bearer gives 401;
  - with it set, the right bearer gives 200 on `/mcp`;
  - a wrong bearer gives 401;
  - the right bearer on `/i` gives 401.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm --filter @career/worker test -- access`
Expected: FAIL.

- [ ] **Step 3: Implement the Access check**

Port these checks from My Odyssey's `functions/_middleware.js`:
- issuer, audience, expiry and email;
- fail closed when unconfigured;
- the three response headers.

Use `jose`'s `jwtVerify(token, getKey, { issuer, audience, algorithms: ['RS256'] })` and catch every error as "no principal". Add the response-headers middleware to every Worker route in `createApp`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm --filter @career/worker test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(auth): verify Access tokens and map callers to scopes"
```

---

### Task 4: App API, Today and week

**Files:**
- Create: `apps/worker/src/db/{today,week,search}.ts`, `apps/worker/src/routes/api.ts`
- Modify: `packages/shared/src/schemas.ts` (view types), `apps/worker/src/app.ts` (mount `/api`)
- Test: `apps/worker/test/api.test.ts`

**Interfaces:**
- Consumes:
  - the repository (Task 2);
  - `requireScope`, `sourceOf` and `asJamie` (Task 3);
  - `londonDay`, `weekStart`, `addDays` and `daysBetween` (Task 1).
- Produces these view types:
  - `CadenceRow = { metric: CadenceMetric; target: number | null; actual: number }`
  - `EntryView = { id: string; ts: string; day: string; kind: WorkKind; value?: number; unit?: string; text?: string }`
  - `TodayView` has these fields:
    - `day: string`
    - `top3: string[]`
    - `pipeline: { new: number; shouldApply: number; applied: number; interview: number; offer: number }`
    - `followUpsDue: { jobId: string; company: string; role: string; followUpOn: string }[]`
    - `cadence: CadenceRow[]`
    - `currentProject: ProjectView | null`
    - `nextCheckpoint: { date: string; label: string; criteria: string; daysLeft: number } | null`
    - `entries: EntryView[]`
  - `WeekView` has these fields:
    - `weekStart: string`
    - `cadence: CadenceRow[]`
    - `applied: { jobId: string; company: string; role: string; day: string }[]`
    - `minutes: { interview_practice: number; project: number; course: number }`
    - `counts: Record<WorkKind, number>`
  - `SearchResult = { entries: EntryView[]; jobs: JobView[] }`
- Produces these functions:
  - `getToday(db, day: string): Promise<TodayView>`
  - `getWeek(db, weekStart: string): Promise<WeekView>`
  - `search(db, q: string, from?: string, to?: string): Promise<SearchResult>`. It does a case-insensitive `LIKE`, with `%` and `_` escaped, on entry text and kind and on job company and role. `from` and `to` filter entry days. Results are newest first, at most 50 of each.
- Produces these routes. All of them use `requireScope('app', deps)`, and a missing day defaults to today in London.

  | Route | Body | Returns |
  | --- | --- | --- |
  | `GET /api/whoami` | | `{ email }` |
  | `GET /api/today?day=` | | `TodayView` |
  | `GET /api/week?start=` | | `WeekView` |
  | `GET /api/search?q=&from=&to=` | | `SearchResult` |
  | `POST /api/entries` | `EntryInput` | `201 { id, created }` |
  | `GET /api/jobs?status=` | | `JobView[]` |
  | `POST /api/jobs/:id/status` | `JobStatusChange` | `{ changed }`, or `404 { "error": "not_found" }` |
  | `GET /api/projects` | | `ProjectView[]` |
  | `POST /api/reviews` | `ReviewInput` | `{ id }` |

  Bad input returns `400 { "error": "invalid", "issues": [...] }`.

**Today rules.** Run Today's queries in one `db.batch()`.

- **`pipeline`:** counts by status, leaving out `should_not_apply` and `rejected`.
- **`followUpsDue`:** jobs with status `applied` and `follow_up_on <= day`, oldest first, at most 5.
- **`cadence`:** always the four rows, in the order applications, networking, recruiter, interview practice, for the week containing `day`.
  - `applications` counts job events to `applied` whose `day` falls in that week.
  - `networking` and `recruiter` count entries.
  - `interview_practice` sums entry `value`, in minutes.
  - `target` comes from `weekly_targets`, or is `null`.
- **`currentProject`:** the lowest `position` with stage `active`, or null.
- **`nextCheckpoint`:** the earliest milestone with `date >= day`, with `daysLeft = daysBetween(day, date)`.
- **`entries`:** that day's entries, newest first, at most 50.
- **`top3`:** build this list in order, then keep the first three. Add "s" only when n ≠ 1.
  1. "Follow up with {company} about {role}", once for each follow-up due.
  2. "Send {n} more application(s) this week", when the applications target is set and not met (n = target − actual).
  3. "Review {n} job(s) marked Should Apply", when `shouldApply` > 0.
  4. "Send {n} more networking message(s)", when that target is set and not met.
  5. "Work on {project name}", when there is a current project.

- [ ] **Step 1: Write the failing tests**

```ts
// apps/worker/test/api.test.ts (excerpt: write all eight)
it('returns empty states with no data', async () => {
  const t = await (await asJamie('/api/today?day=2026-12-14')).json();
  expect(t.top3).toEqual([]);
  expect(t.pipeline).toEqual({ new: 0, shouldApply: 0, applied: 0, interview: 0, offer: 0 });
  expect(t.cadence.map((c: any) => [c.metric, c.target, c.actual])).toEqual([
    ['applications', null, 0], ['networking', null, 0], ['recruiter', null, 0], ['interview_practice', null, 0]]);
  expect(t.currentProject).toBeNull();
  expect(t.nextCheckpoint).toBeNull();
});

it('picks the next checkpoint', async () => {
  await seedMilestones([['2027-01-03', 'Phase 0 complete'], ['2027-01-31', 'Project 1 shipped']]);
  const t = await (await asJamie('/api/today?day=2026-12-14')).json();
  expect(t.nextCheckpoint).toMatchObject({ date: '2027-01-03', label: 'Phase 0 complete', daysLeft: 20 });
});

it('counts a Monday 00:30 BST application in the new week', async () => {
  await upsertJobs(env.DB, [{ jobId: 'j1', company: 'Acme', role: 'Quant Analyst', status: 'should_apply' }], 'job-scan', new Date('2027-06-20T09:00:00Z'));
  await setJobStatus(env.DB, 'j1', { status: 'applied', at: '2027-06-27T23:30:00Z' }, 'app', new Date('2027-06-27T23:30:00Z'));
  expect((await (await asJamie('/api/week?start=2027-06-28')).json()).cadence[0].actual).toBe(1);
  expect((await (await asJamie('/api/week?start=2027-06-21')).json()).cadence[0].actual).toBe(0);
});

it('rejects a Life entry', async () => {
  const res = await asJamie('/api/entries', { method: 'POST', body: JSON.stringify({ kind: 'sleep', value: 7 }) });
  expect(res.status).toBe(400);
  expect((await res.json()).error).toBe('invalid');
});
```

Write the other four as well:
- **`counts this week's applications from job events`:** applications on Fri 11 Dec, Mon 14 Dec and Tue 15 Dec give 2 for day `2026-12-16`.
- **`builds the top 3 in order`:**
  - Set up two applied jobs whose follow-ups are due (Acme, Quant Analyst; Birch, Data Scientist), four Should Apply jobs and one active project.
  - Expect `['Follow up with Acme about Quant Analyst', 'Follow up with Birch about Data Scientist', 'Review 4 jobs marked Should Apply']`.
- **`ignores history`:** three rows upserted as `applied` give applications 0 and no follow-ups due.
- **`refuses /api without Access in production`:**
  - Call `createApp(deps).request('/api/today', { headers: { 'X-Dev-Principal': 'human' } }, { ...env, ...prodEnv() })` and expect 401.
  - Repeat with a Claude service JWT and expect 403.

`seedMilestones` is a small helper in the same file that inserts milestones.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm --filter @career/worker test -- api`
Expected: FAIL.

- [ ] **Step 3: Implement `getToday`, `getWeek`, `search` and the routes**

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm --filter @career/worker test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(api): add Today, week, pipeline, search and write endpoints"
```

---

### Task 5: Ingest and the Job Scan push

**Files:**
- Create: `apps/worker/src/routes/ingest.ts`, `scripts/tracker.ts`, `scripts/push-jobs.ts`
- Modify: `apps/worker/src/app.ts` (mount `/ingest`), root `package.json` (`push:jobs`)
- Test: `apps/worker/test/ingest.test.ts`, `scripts/test/tracker.test.ts`, `scripts/test/fixtures/tracker.csv`

**Interfaces:**
- Consumes: `requireScope('ingest')`, `sourceOf` and `asJamie` (Task 3); the repository (Task 2).
- Produces these routes:

  | Route | Body | Returns |
  | --- | --- | --- |
  | `POST /ingest/entries` | `{ entries: EntryInput[] }`, 1 to 100 | `{ created: number; duplicates: number }` |
  | `POST /ingest/jobs` | `{ rows: JobRowInput[] }`, 1 to 500 | `{ inserted, updated, statusChanges, heldBack }` |

  - A batch over the limit returns `413 { "error": "too_many" }`.
  - Bad input returns `400 invalid`.
  - Each call writes one `sync_runs` row: kind `ingest_entries` or `ingest_jobs`, ok or error, the row count and the raw body.
- Produces `parseTracker(csv: string): { rows: JobRowInput[]; skipped: { line: number; reason: string }[] }` in `scripts/tracker.ts`.
  - It maps Job Scan's `tracker.csv` columns:

    | `tracker.csv` column | `JobRowInput` field |
    | --- | --- |
    | `date_assessed` | `assessedOn` |
    | `job_id` | `jobId` |
    | `company` | `company` |
    | `role` | `role` |
    | `location` | `location` |
    | `score` | `score` |
    | `verdict` | `verdict` |
    | `tailored_pdf` | `tailoredPdf` (file name only) |
    | `url` | `url` |
    | `status` | `status` |
    | `screen_verdict` | `screenVerdict` |
    | `screen_score` | `screenScore` |
    | `screen_ats` | `screenAts` |
  - Empty cells become absent fields.
  - A row that fails `JobRowInput` is skipped, with the first Zod issue as its reason.
- Produces `normaliseStatus(raw: string): JobStatus | null`.
  - It lower-cases and trims the value, and turns spaces and hyphens into underscores.
  - It then accepts the seven statuses, plus `interviewing` (meaning `interview`). An empty value means `new`.
  - Anything else returns null. `parseTracker` then skips the row with the reason `unknown status "<value>"`.
- Produces `scripts/push-jobs.ts <path to tracker.csv>`.
  - It reads `CAREER_HQ_URL`, `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` from the environment. If one is missing, it exits with a message that names the variable, never a value.
  - It posts rows in batches of 500 with both `CF-Access-*` headers.
  - It prints the totals and every skipped line.

- [ ] **Step 1: Build the fixture from the real tracker**

1. On the Mac, list the distinct `status` values in Job Scan's real `tracker.csv` with a short Python `csv` one-liner.
2. If a real value clearly means one of the seven statuses, add it to `normaliseStatus` and to its test.
3. Copy 8 rows into `scripts/test/fixtures/tracker.csv`, giving 9 lines with the header. Replace company names with fake ones. Include:
   - job `1001`, with the role `"Data Scientist, Pricing"` in quotes;
   - one row for each real status;
   - one row with an empty status;
   - job `1004`, with `tailored_pdf` `output/acme_cv.pdf`;
   - a last row (line 9) with the invented status `maybe`.

- [ ] **Step 2: Write the failing tests**

```ts
// apps/worker/test/ingest.test.ts (excerpt: write all six)
const ingest = (path: string, body: unknown) => SELF.fetch(`https://career.test${path}`, {
  method: 'POST', headers: { 'X-Dev-Principal': 'job-scan', 'content-type': 'application/json' }, body: JSON.stringify(body) });

it('does not double-count a replayed batch', async () => {
  const body = { entries: [{ kind: 'networking', text: 'Coffee chat', idempotencyKey: 'push-00000001' }] };
  expect(await (await ingest('/ingest/entries', body)).json()).toEqual({ created: 1, duplicates: 0 });
  expect(await (await ingest('/ingest/entries', body)).json()).toEqual({ created: 0, duplicates: 1 });
});

it("keeps the phone's Applied when Job Scan replays Should Apply", async () => {
  const row = { jobId: 'j-1', company: 'Acme Capital', role: 'Quant Researcher', status: 'should_apply' };
  await ingest('/ingest/jobs', { rows: [row] });
  await asJamie('/api/jobs/j-1/status', { method: 'POST', body: JSON.stringify({ status: 'applied' }) });
  expect((await (await ingest('/ingest/jobs', { rows: [row] })).json()).heldBack).toBe(1);
  expect((await env.DB.prepare("SELECT status FROM jobs WHERE job_id = 'j-1'").first<{ status: string }>())!.status).toBe('applied');
});
```

Write the other four as well:
- `tags writes with the token's label`: `entries.source` is `job-scan`.
- `refuses a Life kind`: gives 400.
- `refuses 101 entries`: gives 413.
- `records a sync run with its raw body`.

```ts
// scripts/test/tracker.test.ts (write all four)
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { parseTracker, normaliseStatus } from '../tracker';
const csv = readFileSync(new URL('./fixtures/tracker.csv', import.meta.url), 'utf8');

it('keeps a quoted comma in the role', () =>
  expect(parseTracker(csv).rows.find((r) => r.jobId === '1001')!.role).toBe('Data Scientist, Pricing'));
it('normalises statuses', () => {
  expect(normaliseStatus('Should Apply')).toBe('should_apply');
  expect(normaliseStatus('')).toBe('new');
  expect(normaliseStatus('Interviewing')).toBe('interview');
  expect(normaliseStatus('maybe')).toBeNull();
});
it('skips an unknown status with its line number', () =>
  expect(parseTracker(csv).skipped).toContainEqual({ line: 9, reason: 'unknown status "maybe"' }));
it('keeps only the PDF file name', () =>
  expect(parseTracker(csv).rows.find((r) => r.jobId === '1004')!.tailoredPdf).toBe('acme_cv.pdf'));
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `pnpm test`
Expected: FAIL.

- [ ] **Step 4: Implement the routes, `parseTracker` and the push script**

Use `csv-parse/sync` with `columns: true`. The root script `push:jobs` runs `tsx scripts/push-jobs.ts`, with `tsx` as a root dev dependency. Task 9 adds the environment.

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(ingest): add entries and jobs ingest and the Job Scan push"
```

---

### Task 6: MCP server for Claude

**Files:**
- Create: `apps/worker/src/mcp/server.ts`, `apps/worker/src/routes/mcp.ts`
- Modify: `apps/worker/src/app.ts` (mount `/mcp`)
- Test: `apps/worker/test/mcp.test.ts`

**Interfaces:**
- Consumes:
  - the repository (Task 2);
  - `getToday`, `getWeek` and `search` (Task 4);
  - `requireScope('mcp')` (Task 3);
  - `londonDay` and `weekStart` (Task 1).
- Produces `createCareerServer(db: D1Database, now: () => Date): McpServer`, using `McpServer` from `@modelcontextprotocol/server`.
  - It registers exactly these 8 tools with `server.registerTool`. Inputs come from the shared schemas, and results are returned as JSON text content.

    | Tool | Input | Returns |
    | --- | --- | --- |
    | `get_today` | `{ day?: Day }` | `TodayView` |
    | `get_week` | `{ week_start?: Day }` | `WeekView` |
    | `log` | `{ kind: WorkKind, value?, unit?, text?, ts?, idempotency_key? }` | `{ id, created }` |
    | `upsert_jobs` | `{ rows: JobRowInput[] }`, at most 500 | `{ inserted, updated, statusChanges, heldBack }` |
    | `set_job_status` | `{ job_id, status, at?, channel?, follow_up_on? }` | `{ found, changed }` |
    | `get_projects` | `{}` | `ProjectView[]` |
    | `add_review` | `{ kind: 'weekly' \| 'monthly', day, fields: ReviewFields }` | `{ id }` |
    | `search` | `{ query, from?, to? }` | `SearchResult` |
- The route is `app.all('/mcp', requireScope('mcp', deps), (c) => createMcpHandler(() => createCareerServer(c.env.DB, deps.now))(c.req.raw, c.env, c.executionCtx))`. Pass the factory, not a built server.
- Every write uses source `claude`. Days default to today in London, and weeks to this week.
- Each tool description says what the tool reads or writes, and says that Career HQ holds Work data only.
- Errors return `isError: true`, with a message built only from validation issues.

- [ ] **Step 1: Write the failing tests**

The tests use the MCP SDK v2 client with Streamable HTTP. Its custom `fetch` routes requests to `SELF.fetch` and adds `X-Dev-Principal: claude`. Check the client package and transport names with Context7.

```ts
// apps/worker/test/mcp.test.ts (excerpt: write all five)
it('lists the 8 tools', async () => {
  const names = (await client.listTools()).tools.map((t) => t.name).sort();
  expect(names).toEqual(['add_review', 'get_projects', 'get_today', 'get_week', 'log', 'search', 'set_job_status', 'upsert_jobs']);
});

it('refuses a Life kind', async () => {
  const r = await client.callTool({ name: 'log', arguments: { kind: 'sleep', value: 7 } })
    .catch(() => ({ isError: true }));
  expect(r.isError).toBe(true);
  expect(await count('SELECT COUNT(*) AS n FROM entries')).toBe(0);
});

it('refuses a caller without the mcp scope', async () => {
  const res = await SELF.fetch('https://career.test/mcp', {
    method: 'POST', headers: { 'X-Dev-Principal': 'job-scan', 'content-type': 'application/json' }, body: '{}' });
  expect(res.status).toBe(403);
});
```

Write the other two as well:
- `tags writes as claude`: after `log` with kind `networking`, `entries.source` is `claude`.
- `set_job_status logs one event`: give it a job, then expect `{ found: true, changed: true }` and one `job_events` row.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm --filter @career/worker test -- mcp`
Expected: FAIL.

- [ ] **Step 3: Implement `createCareerServer` and mount `/mcp`**

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm --filter @career/worker test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(mcp): expose Career HQ to Claude through 8 Work tools"
```

---

### Task 7: The installable app

**Files:**
- Create: `apps/web/src/{main.tsx,router.tsx}`, `src/lib/{api.ts,outbox.ts,keys.ts}`, `src/routes/{Today,Pipeline,Log,SignedOut}.tsx`, `src/components/{Card,EmptyState,QuickLogSheet,TabBar}.tsx`, `pwa.config.ts`, `public/icons/*`, `public/_headers`
- Modify: `apps/web/vite.config.ts` (React, Tailwind, `vite-plugin-pwa` with `pwaOptions`), `apps/web/index.html` (apple-touch-icon, theme colour, `viewport-fit=cover`)
- Test: `src/lib/api.test.ts`, `src/lib/outbox.test.ts`, `src/routes/Today.test.tsx`, `src/router.test.tsx`, `pwa.config.test.ts`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `/api/*` (Task 4); the view types and input schemas from `@career/shared`.
- Produces `createApi(fetchImpl: typeof fetch)`, which returns `{ get<T>(path): Promise<T>; post<T>(path, body, opts?: { idempotencyKey?: string }): Promise<T> }`.
  - Every call uses `redirect: 'manual'` and `credentials: 'include'`.
  - It throws `SignedOutError` on any of:
    - a response of type `opaqueredirect`;
    - a 401;
    - a `TypeError` while `navigator.onLine` is true.
  - The app's `api` is `createApi(fetch)`.
- Produces the outbox:
  - `outbox.enqueue(item: { path: string; body: unknown; idempotencyKey: string }): Promise<void>`
  - `outbox.flush(send: (item) => Promise<Response>): Promise<{ sent: number; remaining: number }>`
  - A 2xx, or any 4xx except 401, removes the item.
  - A network error or a 5xx keeps the item.
  - `SignedOutError` or a 401 stops the flush and keeps everything.
  - Flush runs on load, on the `online` event, and every 60 s while the page is visible.
- Produces `pwaOptions`, exported from `pwa.config.ts` and used by `vite.config.ts`:
  - **Manifest:** name and short name `Career HQ`; `display: 'standalone'`; `start_url: '/'`; icons at 192 and 512 px, plus a 180 px apple-touch-icon; theme and background colours.
  - **Workbox:**
    - no `navigateFallback`;
    - navigations handled `NetworkFirst`, with a 4 s timeout, caching only status 200, and the cache used offline;
    - no runtime caching for `/api/`, `/ingest/` or `/mcp`.
- Produces these screens:
  - **Today:** cards in this order: top 3, cadence, follow-ups due, pipeline counts, current project, next checkpoint, today's entries. When a card's data is missing it shows an `EmptyState` line: "Nothing to do yet", "No follow-ups due", "No active project", "No checkpoint set" or "Nothing logged today". A cadence row with no target shows "no target yet".
  - **Pipeline:** tabs for Should Apply, Applied, Interview, Offer and Rejected. Each row shows company, role, score, follow-up date and the tailored PDF's file name, with buttons that move it to a later stage. Moves go through the outbox.
  - **Log:** quick log and search.
  - **SignedOut:** "You're signed out", with a "Sign in" button that calls `location.assign('/')`.
- Produces the quick log. Its kinds are networking, recruiter, interview practice (minutes), project (minutes), course (minutes) and note. Each write gets a new idempotency key and goes through the outbox.
- Produces the layout and keyboard shortcuts:
  - Below 768 px wide, a bottom tab bar (Today, Pipeline, Log). At 768 px and wider, a sidebar.
  - `n` opens quick log, `/` focuses search, and `j` and `k` move through lists.

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/api.test.ts
it('treats an Access redirect as signed out', async () => {
  const api = createApi(async () => ({ type: 'opaqueredirect', status: 0, ok: false }) as Response);
  await expect(api.get('/api/today')).rejects.toBeInstanceOf(SignedOutError);
});
it('treats a 401 as signed out', async () => {
  const api = createApi(async () => new Response('{}', { status: 401 }));
  await expect(api.get('/api/today')).rejects.toBeInstanceOf(SignedOutError);
});
```

```ts
// src/lib/outbox.test.ts (excerpt: write all three)
import 'fake-indexeddb/auto';
it('queues while offline and sends once with the same key', async () => {
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'networking' }, idempotencyKey: 'abc-00000001' });
  const keys: string[] = [];
  expect(await outbox.flush(async () => { throw new TypeError('offline'); })).toEqual({ sent: 0, remaining: 1 });
  const ok = async (item: { idempotencyKey: string }) => { keys.push(item.idempotencyKey); return new Response(null, { status: 201 }); };
  expect(await outbox.flush(ok)).toEqual({ sent: 1, remaining: 0 });
  expect(keys).toEqual(['abc-00000001']);
});
it('keeps everything when signed out', async () => {
  /* two items; send throws SignedOutError → { sent: 0, remaining: 2 } */
});
```

The third outbox test is `drops a 400 item but keeps a 503 item`.

```ts
// pwa.config.test.ts
import { pwaOptions } from './pwa.config';
it('lets navigations reach Access and never caches the API', () => {
  const wb = pwaOptions.workbox!;
  expect(wb.navigateFallback ?? null).toBeNull();
  const nav = wb.runtimeCaching!.find((r) => r.handler === 'NetworkFirst')!;
  expect(nav.options?.cacheableResponse?.statuses).toEqual([200]);
  const matches = (path: string, mode: string) => wb.runtimeCaching!.some((r) =>
    typeof r.urlPattern === 'function' && r.urlPattern({ request: { mode }, url: new URL('https://x' + path) } as any));
  expect(matches('/', 'navigate')).toBe(true);
  for (const p of ['/api/today', '/ingest/jobs', '/mcp']) expect(matches(p, 'cors')).toBe(false);
});
```

Two component and router tests:
- **`src/routes/Today.test.tsx`:** an all-empty `TodayView` renders "No follow-ups due", "No checkpoint set" and "Nothing logged today", and throws nothing.
- **`src/router.test.tsx`:** when `api.get` throws `SignedOutError`, the router lands on `/signed-out`.

The smoke test, `e2e/smoke.spec.ts`:
1. Run `pnpm seed:local`.
2. Run Chromium against `wrangler dev` serving the built app, with `extraHTTPHeaders: { 'X-Dev-Principal': 'human' }`.
3. Open `/` and see "Next checkpoint".
4. Log "messaged a recruiter" as networking, through quick log.
5. Reload, and see it under today's entries.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm --filter @career/web test`
Expected: FAIL.

- [ ] **Step 3: Build the app**

Once the tests pass, use the frontend-design skill for the visual pass:
- 44 px minimum tap targets;
- the system font stack;
- light and dark themes from `prefers-color-scheme`.

The doc asks for one visual style across both apps. If the RPG repo is cloned on this Mac, copy its colour tokens into the Tailwind theme; copy them, never import them. Otherwise choose a neutral palette now and align it in W2.

- [ ] **Step 4: Run all tests and the e2e smoke**

Run: `pnpm test && pnpm --filter @career/web e2e`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(web): add installable Career HQ app with Today, pipeline and quick log"
```

---

### Task 8: Seed projects, checkpoints and targets from the plan

**Files:**
- Create: `seed/plan.json`, `scripts/seed.ts`, `scripts/seed-plan.ts`
- Modify: root `package.json` (`seed:local`, `seed:remote`)
- Test: `apps/worker/test/seed.test.ts`

**Interfaces:**
- Produces the `Plan` type:
  - `projects: { name: string; position: number; weeks: string; stage: 'planned' | 'active' | 'shipped'; repo?: string }[]`
  - `milestones: { date: string; label: string; criteria: string }[]`
  - `weeklyTargets: { from: string; to: string; metric: CadenceMetric; target: number }[]`
- Produces `buildSeedSql(plan: Plan): string[]` in `scripts/seed.ts`, which imports nothing from Node.
  - It returns one idempotent `INSERT ... ON CONFLICT ... DO UPDATE` per row, with single quotes doubled.
  - Weekly targets expand to every Monday from `from` to `to`, inclusive.
- Produces `scripts/seed-plan.ts`, which writes the statements to `seed/out.sql`.
- Produces two root scripts. Both write the SQL, then run `wrangler d1 execute career-db --file seed/out.sql` from `apps/worker`:
  - `seed:local` adds `--local`;
  - `seed:remote` adds `--remote`.

`seed/plan.json` holds these values, copied from the Quant Portfolio & Job Plan.

**Projects:**

| Position | Name | Weeks | Stage |
| --- | --- | --- | --- |
| 0 | Fitness report app | | shipped |
| 1 | Volatility forecasting | 3–6 | active (its data and baselines are due by 3 Jan) |
| 2 | Crypto factor research (flagship) | 7–12 | planned |
| 3 | Football model vs the betting market | 13–15 | planned |
| 4 | Options and the volatility surface | 16–18 | planned |
| 5 | Tennis in-play pricing | 19–21 | planned |

Leave `repo` empty until each repo is made from quant-project-template. Until W2 adds stage changes to the app, Jamie edits `plan.json` and re-seeds, which is safe.

**Milestones:**

| Date | Label |
| --- | --- |
| 2027-01-03 | Phase 0 complete; project 1 data and baselines built |
| 2027-01-31 | Project 1 shipped; flagship signals done; CV, LinkedIn and tracker ready |
| 2027-02-28 | Flagship shipped and paper trading; first 15–20 applications sent |
| 2027-03-28 | Football project shipped (21 Mar); options project started; FRM study on track (~50 h) |
| 2027-04-25 | Options project shipped; tennis project underway (ships 2 May); FRM registered (early window closes 30 Apr) |
| 2027-06-27 | Interviewing; FRM mocks started |

These labels mention FRM, but only as checkpoint text taken from the career plan. FRM study itself stays in My Odyssey.

**Weekly targets:** from 2027-02-01 to 2027-06-28:

| Metric | Target |
| --- | --- |
| `applications` | 5 |
| `networking` | 2 |
| `recruiter` | 1 |
| `interview_practice` | 60 (minutes) |

- [ ] **Step 1: Write the failing tests**

```ts
// apps/worker/test/seed.test.ts
import { env } from 'cloudflare:test';
import { it, expect } from 'vitest';
import plan from '../../../seed/plan.json';
import { buildSeedSql, type Plan } from '@career/scripts/seed';
import { count } from './helpers';

const apply = () => env.DB.batch(buildSeedSql(plan as Plan).map((s) => env.DB.prepare(s)));
const targetFor = async (week: string, metric: string) =>
  (await env.DB.prepare('SELECT target FROM weekly_targets WHERE week_start = ? AND metric = ?').bind(week, metric).first<{ target: number }>())?.target ?? null;

it('is idempotent', async () => {
  await apply(); await apply();
  expect(await count('SELECT COUNT(*) AS n FROM projects')).toBe(6);
  expect(await count('SELECT COUNT(*) AS n FROM milestones')).toBe(6);
  expect(await count('SELECT COUNT(*) AS n FROM weekly_targets')).toBe(88);
});

it('runs targets from Mon 1 Feb to Mon 28 Jun 2027', async () => {
  await apply();
  expect(await targetFor('2027-01-25', 'applications')).toBeNull();
  expect(await targetFor('2027-02-01', 'applications')).toBe(5);
  expect(await targetFor('2027-06-28', 'interview_practice')).toBe(60);
  expect(await targetFor('2027-07-05', 'applications')).toBeNull();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm --filter @career/worker test -- seed`
Expected: FAIL.

- [ ] **Step 3: Implement `plan.json`, `buildSeedSql` and the scripts**

- [ ] **Step 4: Run tests to verify they pass, then seed locally**

Run: `pnpm test && pnpm seed:local`
Expected: PASS. Local Today shows "Next checkpoint: Sun 3 Jan", with "Volatility forecasting" as the current project.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(seed): seed projects, checkpoints and weekly targets from the plan"
```

---

### Task 9: Deploy, protect and connect

**Files:**
- Modify: `apps/worker/wrangler.jsonc` (`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`), root `package.json` (`push:jobs` environment)
- Modify: `docs/setup-notes.md` with the hostname, the AUD tag, the token labels and their expiry dates, and which connector route worked. Never secrets.

**Interfaces:**
- Consumes: everything above.
- Produces:
  - the live Worker at `https://career-hq.<your-subdomain>.workers.dev`, behind Access;
  - service tokens `career-hq-claude` (`mcp`) and `career-hq-job-scan` (`ingest`);
  - the Career HQ custom connector in Claude;
  - the push, wired into Job Scan;
  - the app on the Mac's Dock and the iPhone's Home Screen.
- A Shortcuts token waits until a Shortcut needs it.

- [ ] **Step 1: Build, migrate and deploy**

```bash
pnpm build
cd apps/worker
pnpm exec wrangler d1 migrations apply career-db --remote
pnpm exec wrangler deploy
cd ../.. && pnpm seed:remote
```

Expected: the deploy prints the `workers.dev` URL. `/api/today` answers `503 not_configured` until Step 4, so the app fails closed.

- [ ] **Step 2: Turn on Access (Jamie, guided)**

1. In the dashboard, open Workers & Pages, then career-hq, then Settings, then Domains & Routes.
2. On `workers.dev`, choose **Enable Cloudflare Access**. Then choose **Manage Cloudflare Access** and set:
   - the policy to allow only Jamie's email;
   - the session duration to the longest option offered.
3. Copy the application's AUD tag into `ACCESS_AUD`, and the team domain into `ACCESS_TEAM_DOMAIN`.
4. Confirm that Preview URLs are off.

- [ ] **Step 3: Create the service tokens (Jamie, guided)**

1. In Zero Trust, open Access controls, then Service credentials, then Service Tokens.
2. Create `career-hq-claude` and `career-hq-job-scan`, each lasting one year. Record the expiry dates in setup notes.
3. Save each Client ID and Client Secret in the Mac's Passwords app: the secret is shown only once.
4. On the Career HQ Access application, add a **Service Auth** policy that includes both tokens.
5. In Access settings, turn on **Strict service token authentication** if it is off. Failed machine calls then get 401 or 403 instead of a login redirect.

- [ ] **Step 4: Set the secrets and redeploy**

```bash
cd apps/worker
pnpm exec wrangler secret put ALLOWED_EMAIL
pnpm exec wrangler secret put SERVICE_TOKENS
# paste: {"<claude client id>":{"label":"claude","scopes":["mcp"]},"<job scan client id>":{"label":"job-scan","scopes":["ingest"]}}
pnpm exec wrangler deploy
```

- [ ] **Step 5: Verify the edges**

Set `JS_ID` and `JS_SECRET` (Job Scan) and `CL_ID` and `CL_SECRET` (Claude) with `read -s`, so the values stay out of shell history. Then run:

| Request | Expected |
| --- | --- |
| `curl -s -o /dev/null -w "%{http_code}" https://<host>/api/today` | `302` (the Access login) |
| `curl -s -X POST https://<host>/ingest/entries -H "CF-Access-Client-Id: $JS_ID" -H "CF-Access-Client-Secret: $JS_SECRET" -H 'content-type: application/json' -d '{"entries":[{"kind":"note","text":"deploy check","idempotencyKey":"deploy-check-0001"}]}'` | `{"created":1,"duplicates":0}` |
| The Job Scan headers on `POST /mcp` | `403` |
| The Claude headers on `GET /api/today` | `403` |

- [ ] **Step 6: Install the app (Jamie, guided)**

1. **Mac:** in Safari, open the URL, sign in with the Access email code, then choose File, Add to Dock.
2. **iPhone:** in Safari, open the URL and sign in. Choose Share, Add to Home Screen, with Open as Web App on.
3. Open it from the Home Screen and sign in again: Home Screen web apps keep their own cookies.

Expected: Today shows "Next checkpoint: Sun 3 Jan" on both.

If signing in inside the Home Screen app doesn't come back to the app, re-add it with Open as Web App off, so it opens in Safari. Note this in setup notes.

- [ ] **Step 7: Connect Claude (Jamie, guided)**

1. In Claude, open Settings, then Connectors, then **Add custom connector**. Use the URL `https://<host>/mcp`, with the Claude token's values as the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers.
2. If the form takes only one header, use single-header mode:
   1. Set the Access application's `read_service_tokens_from_header` to `Authorization`. Do this through the API, with the GET then PUT shown in Cloudflare's service-token docs. Use a temporary API token with Access: Apps and Policies Write, and delete the token afterwards.
   2. Send `Authorization: {"cf-access-client-id": "<id>", "cf-access-client-secret": "<secret>"}`.
3. If neither works, use the bearer fallback:
   1. Create a second Access application for the path `/mcp`, with a Bypass policy.
   2. Generate a long random token, and run `wrangler secret put MCP_BEARER_SHA256` with the token's SHA-256 hex.
   3. Give Claude `Authorization: Bearer <token>`.
4. In a new chat, ask: "Using Career HQ, what's left before 3 Jan?"

Expected: Claude calls `get_today` and names the checkpoint and its countdown. Record in setup notes which route worked.

- [ ] **Step 8: Wire the Job Scan push**

1. Store the Job Scan token in the Mac's Keychain. Each command prompts for the value, so nothing lands in shell history:
   ```bash
   security add-generic-password -a "$USER" -s career-hq-job-scan-id -w
   security add-generic-password -a "$USER" -s career-hq-job-scan-secret -w
   ```
2. Set the root `push:jobs` script to: `CAREER_HQ_URL=https://<host> CF_ACCESS_CLIENT_ID=$(security find-generic-password -s career-hq-job-scan-id -w) CF_ACCESS_CLIENT_SECRET=$(security find-generic-password -s career-hq-job-scan-secret -w) tsx scripts/push-jobs.ts`.
3. Run `pnpm push:jobs "<Job Scan folder>/tracker.csv"`.

Expected: the totals print, and every skipped line is listed. Pipeline shows the Should Apply count. This week's applications stay 0, because history writes no events.

Finally, add one line to Job Scan's README and to its weekly-run skill: "After a scan, run `pnpm --dir ~/Code/career-hq push:jobs <this folder>/tracker.csv`."

- [ ] **Step 9: Check the separation**

Run: `pnpm --filter @career/worker exec wrangler d1 execute career-db --remote --command "SELECT DISTINCT kind FROM entries"`

Expected: only Work kinds. No My Odyssey connector or token appears anywhere in this repo.

- [ ] **Step 10: Record setup notes, tag and push**

```bash
git add -A
git commit -m "chore: deploy Career HQ v0.1.0 behind Access and connect Claude"
git tag v0.1.0
git push origin main --tags
```

Phase W1 is done when:
- Career HQ is on the iPhone Home Screen and the Mac Dock, behind Access.
- The Job Scan push fills the pipeline, and Jamie can tick Applied from the phone.
- Claude answers "what's left before 3 Jan?" through the connector.
- `career-db` holds only Work data.
- Jamie has used Today three days running, which is the gate for W2.
