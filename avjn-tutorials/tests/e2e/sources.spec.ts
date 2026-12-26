/** A subsection's Sources is a bar of its own, closed to start with. */
import { expect, openPlace, test } from "./fixtures.ts";

test("Sources has its own bar and opens from it", async ({ page }) => {
    await openPlace(page, "3.2.2.1.2");
    const sources = page.locator('article[id="3.2.2.1.2"] details.sources');
    const bar = sources.locator("summary");

    await expect(sources.locator("li").first()).toBeHidden();
    await expect(bar.locator("svg")).toBeVisible();
    await expect(bar).toHaveCSS("border-top-style", "solid");
    await expect(sources).toHaveCSS("border-top-style", "solid");
    await bar.click();
    await expect(sources.locator("li").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
