import { defineConfig, devices } from '@playwright/test';

// NFR-02: Chromium and WebKit (Chrome and Safari).
// Two servers, each with its own build folder (NEXT_DIST_DIR), so they never
// share a Turbopack cache with each other or with the owner's `.next`:
// - the production build on 3100 (/dev is not built there; no sample data),
// - `next dev` on 3101 with DATA_SOURCE=sample: the dev-only component
//   gallery and the screens on sample data (appointments.spec.ts).
// The stage 7 screen specs (patients, checks, progress, notes, banned-text,
// error-states) run in the chromium/webkit projects but on the sample dev
// server: each sets `test.use({ baseURL: SAMPLE_SERVER })` (port 3101).
const DEV_SERVER = /(gallery|appointments)\.spec\.ts/;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  projects: [
    {
      name: 'chromium',
      testIgnore: DEV_SERVER,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3100' },
    },
    {
      name: 'webkit',
      testIgnore: DEV_SERVER,
      use: { ...devices['Desktop Safari'], baseURL: 'http://localhost:3100' },
    },
    {
      name: 'gallery-chromium',
      testMatch: DEV_SERVER,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3101' },
    },
    {
      name: 'gallery-webkit',
      testMatch: DEV_SERVER,
      use: { ...devices['Desktop Safari'], baseURL: 'http://localhost:3101' },
    },
  ],
  webServer: [
    {
      command: 'npx next build && npx next start -p 3100',
      env: { NEXT_DIST_DIR: '.next-e2e' },
      url: 'http://localhost:3100',
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: 'npx next dev -p 3101',
      env: { NEXT_DIST_DIR: '.next-e2e-dev', DATA_SOURCE: 'sample' },
      url: 'http://localhost:3101/dev/gallery',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
