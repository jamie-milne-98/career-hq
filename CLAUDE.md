# Career HQ

An installable web app (PWA) for Jamie's job search: one Cloudflare Worker (Hono) serving the React app, `/api` (app), `/ingest` (machines) and `/mcp` (Claude), with D1 (`career-db`) behind Cloudflare Access.

## Commands

- `pnpm test` – every package's tests
- `pnpm typecheck` – `tsc --noEmit` in every package
- `pnpm --filter @career/worker dev` – Worker on wrangler dev (copy `apps/worker/.dev.vars.example` to `.dev.vars` first)
- `pnpm --filter @career/web dev` – Vite dev server for the app
- `pnpm build` – build the app into `apps/web/dist`
- `pnpm seed:local` / `pnpm seed:remote` – seed projects, checkpoints and targets from `seed/plan.json`
- `pnpm push:jobs <tracker.csv>` – push Job Scan's tracker to `/ingest/jobs`
- Deploy (from `apps/worker`): `pnpm exec wrangler d1 migrations apply career-db --remote`, then `pnpm exec wrangler deploy`

## Global constraints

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
  - `@cloudflare/vitest-plugin` (formerly `@cloudflare/vitest-pool-workers`);
  - Wrangler's assets and preview-URL settings.

## Do not touch

- Applied migrations are immutable: add a new numbered file instead.
- Never commit `.dev.vars`.
- Never add a Life feature, Life data or a call to My Odyssey.
- Never add a route without `requireScope`, apart from `/health`.
