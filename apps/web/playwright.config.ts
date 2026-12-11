import { defineConfig } from '@playwright/test';

const PORT = 8788;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    extraHTTPHeaders: { 'X-Dev-Principal': 'human' },
    serviceWorkers: 'block',
    trace: 'off',
  },
  webServer: {
    cwd: '../worker',
    command:
      `sh -c '[ -f .dev.vars ] || cp .dev.vars.example .dev.vars; ` +
      `pnpm exec wrangler d1 migrations apply career-db --local && pnpm exec wrangler dev --port ${PORT}'`,
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
