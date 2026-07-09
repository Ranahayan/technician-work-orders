import { defineConfig, devices } from '@playwright/test';

// E2E runs against its own dev server on a dedicated port, pointed at an
// isolated (and reset-to-empty) data file so it never touches dev data.
const PORT = 3100;
const STORE = 'e2e/.data/work-orders.json';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `rm -f ${STORE} && WORK_ORDERS_FILE=${STORE} pnpm exec next dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
