import { readFileSync, writeFileSync } from 'node:fs';
import { buildSeedSql, type Plan } from './seed';

const planUrl = new URL('../seed/plan.json', import.meta.url);
const outUrl = new URL('../seed/out.sql', import.meta.url);
const statements = buildSeedSql(JSON.parse(readFileSync(planUrl, 'utf8')) as Plan);
writeFileSync(outUrl, statements.map((s) => `${s};`).join('\n') + '\n');
console.log(`Wrote ${statements.length} statements to seed/out.sql`);
