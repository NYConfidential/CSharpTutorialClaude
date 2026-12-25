/** The front page's header keeps "Tutorials" and the buttons on one row unless the screen is very narrow. */
import { expect, test } from "./fixtures.ts";

async function rows(page: import("@playwright/test").Page) {
    return page.evaluate(() => {
        const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();

        return { title: top(".home-header h1"), nav: top(".home-header nav"), version: top(".home-header .app-version") };
    });
}

for (const width of [360, 412, 820, 1280]) {
    test(`title and buttons share a row at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/");
        const { title, nav, version } = await rows(page);

        expect(nav.left).toBeGreaterThanOrEqual(title.right - 1);
        expect(Math.abs(nav.top + nav.height / 2 - (title.top + title.height / 2))).toBeLessThan(8);
        expect(version.top).toBeGreaterThanOrEqual(Math.max(title.bottom, nav.bottom) - 1);
    });
}

test("the buttons drop under the title at 290px", async ({ page }) => {
    await page.setViewportSize({ width: 290, height: 800 });
    await page.goto("/");
    const { title, nav } = await rows(page);

    expect(nav.top).toBeGreaterThanOrEqual(title.bottom - 1);
    expect(nav.right).toBeLessThanOrEqual(290);
});
