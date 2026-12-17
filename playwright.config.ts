import { defineConfig } from '@playwright/test';

/**
 * Playwright verification config for Phase 6 automated accessibility (axe-core),
 * mobile/desktop layout geometry, reduced-motion, and keyboard-only walkthroughs.
 * Uses local Chrome channel to avoid downloading redundant browser binaries.
 */
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    trace: 'off',
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
