import { defineConfig, devices } from '@playwright/test'

// PW_PORT lets two checkouts (e.g. worktrees) run their tests side by side.
const PORT = Number(process.env.PW_PORT) || 4317

/**
 * Smoke tests against the real production build: the same prerendered HTML and
 * bundles that GitHub Pages serves. `npm test` builds first, then previews.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /responsive\.spec/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /responsive\.spec/ },
    // Every page at every breakpoint, with screenshots: `npm run test:responsive`.
    { name: 'responsive', use: { ...devices['Desktop Chrome'] }, testMatch: /responsive\.spec/ },
  ],
  webServer: {
    // Playwright builds the site itself, so one command gives the tests a production
    // build to run against. In CI the workflow builds once and sets PW_BUILT, because
    // both suites would otherwise build the same site again.
    command: `${process.env.PW_BUILT ? '' : 'npm run build && '}npx vite preview --port ${PORT} --strictPort`,
    // The chatbot's AI is a fake host: tests answer it themselves, or it is
    // blocked and the chatbot falls back to its built-in answers. The analytics
    // token is a dummy: the beacon is requested (and blocked by the tests).
    env: { VITE_CHAT_API_URL: 'https://chat.invalid', VITE_CF_ANALYTICS_TOKEN: 'test-token' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // The build does the lot before the preview answers: the AVIF and WebP copies of
    // every screenshot, both bundles, the prerender, llms.txt and the share images. On a
    // runner that is about two minutes from cold (three on a bad day), so three minutes
    // was too tight once Dustboard's captures joined. With PW_BUILT it only starts the
    // preview, which answers at once.
    timeout: 360_000,
  },
})
