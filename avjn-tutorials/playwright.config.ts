/**
 * End-to-end tests, run against a production build served by "vite preview". The first run on a computer needs a
 * browser: npx playwright install chromium
 */
import { defineConfig, devices } from "@playwright/test";

const PORT = 4179;
// Set E2E_BASE_URL to test a deployed site instead, as the deploy workflow does with the live dev site.
const live = process.env.E2E_BASE_URL;
const phone = { ...devices["Desktop Chrome"], isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

export default defineConfig({
    testDir: "tests/e2e",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    reporter: process.env.CI ? [["list"], ["github"]] : "list",
    // Over the internet one slow answer shouldn't turn a run red. A test that passes only on a retry is listed as flaky.
    retries: live ? 2 : 0,
    use: {
        baseURL: live || `http://localhost:${PORT}`,
        trace: "retain-on-failure",
        // Set PLAYWRIGHT_CHROMIUM to use a Chromium that is already installed instead of Playwright's own.
        launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined },
    },
    projects: [
        { name: "phone-290", use: { ...phone, viewport: { width: 290, height: 640 } } },
        { name: "phone-360", use: { ...phone, viewport: { width: 360, height: 780 } } },
        { name: "tablet", use: { ...phone, viewport: { width: 800, height: 1280 } } },
        { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    ],
    webServer: live
        ? undefined
        : {
              command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
              url: `http://localhost:${PORT}`,
              reuseExistingServer: false,
              timeout: 120_000,
          },
});
