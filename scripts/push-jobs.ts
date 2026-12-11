import { readFileSync } from 'node:fs';
import { parseTracker } from './tracker';

const BATCH = 500;

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing environment variable ${name}.`);
    process.exit(1);
  }
  return v;
}

async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error('Usage: pnpm push:jobs <path to tracker.csv>');
    process.exit(1);
  }
  const base = required('CAREER_HQ_URL').replace(/\/+$/, '');
  const headers = {
    'CF-Access-Client-Id': required('CF_ACCESS_CLIENT_ID'),
    'CF-Access-Client-Secret': required('CF_ACCESS_CLIENT_SECRET'),
    'content-type': 'application/json',
  };

  const { rows, skipped } = parseTracker(readFileSync(path, 'utf8'));
  const totals = { inserted: 0, updated: 0, statusChanges: 0, heldBack: 0 };
  for (let i = 0; i < rows.length; i += BATCH) {
    const res = await fetch(`${base}/ingest/jobs`, {
      method: 'POST',
      headers,
      redirect: 'manual',
      body: JSON.stringify({ rows: rows.slice(i, i + BATCH) }),
    });
    if (!res.ok) {
      console.error(`Push failed at rows ${i + 1}–${Math.min(i + BATCH, rows.length)}: HTTP ${res.status}`);
      process.exit(1);
    }
    const r = (await res.json()) as typeof totals;
    for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += r[k];
  }

  console.log(`Sent ${rows.length} rows: ${totals.inserted} new, ${totals.updated} updated, ` +
    `${totals.statusChanges} status changes, ${totals.heldBack} held back.`);
  if (skipped.length) {
    console.log(`Skipped ${skipped.length} lines:`);
    for (const s of skipped) console.log(`  line ${s.line}: ${s.reason}`);
  }
}

main().catch((e: unknown) => {
  console.error(`Push failed: ${e instanceof Error ? e.message : 'unknown error'}`);
  process.exit(1);
});
