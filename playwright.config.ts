import { defineConfig, devices } from '@playwright/test';

// NFR-02: Chromium and WebKit (Chrome and Safari).
// Two servers, each with its own build folder (NEXT_DIST_DIR), so they never
// share a Turbopack cache with each other or with the owner's `.next`:
// - the production build on 3100 (screens; /dev is not built there),
// - `next dev` on 3101 for the dev-only component gallery.
const GALLERY = /gallery\.spec\.ts/;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  projects: [
    {
      name: 'chromium',
      testIgnore: GALLERY,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3100' },
    },
    {
      name: 'webkit',
      testIgnore: GALLERY,
      use: { ...devices['Desktop Safari'], baseURL: 'http://localhost:3100' },
    },
    {
      name: 'gallery-chromium',
      testMatch: GALLERY,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3101' },
    },
    {
      name: 'gallery-webkit',
      testMatch: GALLERY,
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
      env: { NEXT_DIST_DIR: '.next-e2e-dev' },
      url: 'http://localhost:3101/dev/gallery',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
