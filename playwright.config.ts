import { defineConfig } from '@playwright/test';

/** Runs the exported web app on a phone-sized screen. Build it first with `npm run e2e:build`. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/.out',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:8124',
    viewport: { width: 393, height: 851 },
    hasTouch: true,
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
    permissions: ['geolocation'],
    actionTimeout: 10_000,
    screenshot: 'only-on-failure',
    trace: process.env.CI ? 'on-first-retry' : 'off',
  },
  webServer: { command: 'node e2e/serve.mjs dist 8124', url: 'http://localhost:8124', reuseExistingServer: !process.env.CI },
});
