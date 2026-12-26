/** A section header's title brings that header to the top of the screen; its badge still opens the menu. */
import { expect, openPlace, test } from "./fixtures.ts";

test("a section's title scrolls its header to the top", async ({ page }) => {
    await openPlace(page, "3.2.2");
    const section = page.locator('section[id="3.2.2.1"]');
    const header = section.locator(":scope > .level-head");
    const title = header.getByRole("button", { name: "Working with bits" });
    const top = () => header.evaluate((element) => element.getBoundingClientRect().top);

    // Where the scrolling area starts: the screen's top, or the lesson pane's on a wide screen.
    const start = await page
        .locator(".app-main")
        .evaluate((main) => (getComputedStyle(main).overflowY === "visible" ? 0 : main.getBoundingClientRect().top));

    await title.scrollIntoViewIfNeeded();
    expect((await top()) - start).toBeGreaterThan(60);
    await title.click();
    await expect.poll(async () => Math.abs((await top()) - start)).toBeLessThan(2);
});
