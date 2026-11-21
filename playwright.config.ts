import { defineConfig, devices } from '@playwright/test';

// NFR-02: Chromium and WebKit (Chrome and Safari).
// Two servers: the production build (screens; /dev is 404 there) on 3100,
// and `next dev` on 3101 for the dev-only component gallery.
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
      command: 'npm run build && npx next start -p 3100',
      url: 'http://localhost:3100',
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: 'npx next dev -p 3101',
      url: 'http://localhost:3101/dev/gallery',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
