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

    // The open list has its own border and ends above the navigation panel, which is bordered too.
    const list = sources.locator("ul");
    const panel = page.locator('article[id="3.2.2.1.2"] .subsection-end');
    await expect(list).toHaveCSS("border-bottom-style", "solid");
    await expect(panel).toHaveCSS("border-top-style", "solid");
    const [listBox, panelBox] = [await list.boundingBox(), await panel.boundingBox()];
    expect(panelBox!.y - (listBox!.y + listBox!.height)).toBeGreaterThanOrEqual(12);

    // The five badges stay on one row.
    const tops = await panel.locator(".back-row > *").evaluateAll((badges) => badges.map((b) => b.getBoundingClientRect().top));
    expect(new Set(tops.map(Math.round)).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
