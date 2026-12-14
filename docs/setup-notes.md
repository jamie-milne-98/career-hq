# Career HQ setup notes

Record identifiers and dates here. **Never put a secret in this file**: no Client Secret, API token, bearer token or JWT.

| Item | Value |
| --- | --- |
| D1 database `career-db` id | `1b779ac8-3119-4045-bed9-40ca278ca159` (created 14 Dec 2026, region WEUR; also in `apps/worker/wrangler.jsonc`) |
| Worker hostname | `https://career-hq.jamiemilne1998.workers.dev` (first deployed 14 Dec 2026) |
| Access team domain | `jamiemilne.cloudflareaccess.com` |
| Access application AUD tag | `9cc8023f264aae19f3586a92fd6dc9010aa6dd77055aeebb9704cb2f3e7c0cbf` |
| Service token `career-hq-claude` (scope `mcp`) | Client ID: `d6341ec278878e7d2806993789ed66d7.access` · expires 2027-12-14 |
| Service token `career-hq-job-scan` (scope `ingest`) | Client ID: `81a86ac9709791f860c67d16eaa96aec.access` · expires 2027-12-14 |
| Claude connector route that worked | Two headers: sign-in method "No sign-in", with `cf-access-client-id` and `cf-access-client-secret` as custom headers (14 Dec 2026). OAuth fails: Claude tries to register with Access's sign-in service. |
| Home Screen sign-in | Works as a web app; installed on the Mac Dock and iPhone Home Screen (14 Dec 2026) |

## Built and tested (Phase W1, Tasks 1–8)

- [x] Monorepo, London-day helpers, Worker skeleton (Task 1)
- [x] D1 schema, shared schemas, repository (Task 2)
- [x] Access check and scopes (Task 3)
- [x] App API: Today, week, pipeline, search, writes (Task 4)
- [x] Ingest and the Job Scan push script (Task 5)
- [x] MCP server with the 8 Work tools (Task 6)
- [x] Installable app: Today, pipeline, quick log, offline outbox (Task 7)
- [x] Seed from the plan, checked locally (Task 8)
- [x] `wrangler deploy --dry-run` bundles (247 KiB gzip)

## Deploy checklist (Phase W1, Task 9)

- [x] 1. `wrangler d1 create career-db`, then put its id in `apps/worker/wrangler.jsonc` and above.
- [x] 2. From the repo root: `pnpm build`. Then from `apps/worker`: `pnpm exec wrangler d1 migrations apply career-db --remote` and `pnpm exec wrangler deploy`. Then from the root: `pnpm seed:remote`.
      Until step 4, `/api/today` answers `503 not_configured`: the app fails closed.
- [x] 3. Dashboard → Workers & Pages → career-hq → Settings → Domains & Routes → `workers.dev` → **Enable Cloudflare Access**. Allow only Jamie's email and set the longest session. Copy the AUD tag and team domain into `wrangler.jsonc`. Check that preview URLs are off.
- [x] 4. Zero Trust → Access controls → Service credentials → Service Tokens: create `career-hq-claude` and `career-hq-job-scan` (one year). Save each secret in Passwords. Add a **Service Auth** policy for both tokens, and turn on **Strict service token authentication**.
- [x] 5. `wrangler secret put ALLOWED_EMAIL` and `wrangler secret put SERVICE_TOKENS` (JSON: `{"<claude client id>":{"label":"claude","scopes":["mcp"]},"<job scan client id>":{"label":"job-scan","scopes":["ingest"]}}`), then `wrangler deploy` again.
- [x] 6. Check the edges: no cookie on `/api/today` → 302; Job Scan headers on `POST /ingest/entries` → `{"created":1,"duplicates":0}`; Job Scan on `POST /mcp` → 403; Claude on `GET /api/today` → 403.
- [x] 7. Install the app: Safari on the Mac (File → Add to Dock); Safari on the iPhone (Share → Add to Home Screen, Open as Web App on), then sign in again inside the Home Screen app.
- [x] 8. Connect Claude: Settings → Connectors → Add custom connector, URL `https://<host>/mcp`, with the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers. Fallbacks are in the W1 plan, Task 9 step 7.
- [x] 9. Job Scan push: store the token in Keychain (`security add-generic-password -a "$USER" -s career-hq-job-scan-id -w`, and the same with `-secret`). Then point the root `push:jobs` script at the host and run `pnpm push:jobs "<Job Scan folder>/tracker.csv"`. Check that the skipped lines list no real status label. If one appears, add it to `normaliseStatus` in `scripts/tracker.ts`.
- [x] 10. Separation check: `wrangler d1 execute career-db --remote --command "SELECT DISTINCT kind FROM entries"` lists only Work kinds.

## First Job Scan push (14 Dec 2026)

- 228 tracker rows: 227 sent, 1 skipped (line 161, a failed scrape with no company or title).
- `career-db` after the push: 227 jobs (39 applied, 1 interview, 11 rejected, 176 should not apply), 0 job events, entry kinds `note` only.
