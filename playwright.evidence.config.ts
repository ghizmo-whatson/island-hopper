import { defineConfig } from '@playwright/test';

const port = 4173;

// Runtime evidence, not tests: walks through a feature in the production build and records
// screenshots and a video at desktop and 320 px wide. `npm run verify` doesn't run these.
//
//   npm run evidence -- tests/evidence/issue-<n>.spec.ts
//
// Output goes to .verification/issue-<n>/screenshots/ and .verification/issue-<n>/video/.
export default defineConfig({
  testDir: './tests/evidence',
  outputDir: './test-results/evidence',
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    browserName: 'chromium',
    launchOptions: { slowMo: 400 },
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 800 }, video: { mode: 'on', size: { width: 1280, height: 800 } } },
    },
    {
      name: 'small-screen',
      use: { viewport: { width: 320, height: 720 }, video: { mode: 'on', size: { width: 320, height: 720 } } },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // Always start a fresh server, and stop it afterwards, so evidence never shows an old build.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
