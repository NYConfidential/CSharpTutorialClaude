/** The front page's header keeps "Tutorials" and the buttons on one row, at any width and text size. */
import { expect, test } from "./fixtures.ts";

async function rows(page: import("@playwright/test").Page) {
    return page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const title = document.querySelector<HTMLElement>(".home-header h1")!;

        return {
            title: box(".home-header h1"),
            nav: box(".home-header nav"),
            version: box(".home-header .app-version"),
            titleCutOff: title.scrollWidth > title.clientWidth + 1,
        };
    });
}

// The text size set in the browser or on the device, which the app follows until the reader chooses another.
for (const textSize of [16, 21, 24]) {
    for (const width of [290, 360, 412, 820, 1280]) {
        test(`title and buttons share a row at ${width}px with ${textSize}px text`, async ({ page }) => {
            const session = await page.context().newCDPSession(page);
            await session.send("Page.enable");
            await session.send("Page.setFontSizes", { fontSizes: { standard: textSize } });
            // As "Reset to system default" in Options leaves it.
            await page.addInitScript(() =>
                localStorage.setItem("csharp-tutorial:font-settings:v4", JSON.stringify({ followSystemSize: true })),
            );
            await page.setViewportSize({ width, height: 800 });
            await page.goto("/");
            const { title, nav, version, titleCutOff } = await rows(page);

            expect(titleCutOff).toBe(false);
            expect(nav.left).toBeGreaterThanOrEqual(title.right - 1);
            expect(nav.right).toBeLessThanOrEqual(width);
            expect(Math.abs(nav.top + nav.height / 2 - (title.top + title.height / 2))).toBeLessThan(8);
            expect(version.top).toBeGreaterThanOrEqual(Math.max(title.bottom, nav.bottom) - 1);
        });
    }
}
