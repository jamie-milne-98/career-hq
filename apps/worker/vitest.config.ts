import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            ENVIRONMENT: 'development',
            ACCESS_TEAM_DOMAIN: 'dev.invalid',
            ACCESS_AUD: 'dev',
            ALLOWED_EMAIL: 'dev@example.com',
            SERVICE_TOKENS: '{}',
          },
        },
      }),
    ],
    test: { setupFiles: ['./test/apply-migrations.ts', './test/reset.ts'] },
  };
});
