import { expect, test } from "./fixtures";

test("the area's header holds its heading and Expand all on one row", async ({ page }) => {
    await page.goto("/#/13.7.1");
    const heading = await page.getByRole("button", { name: "Type definitions" }).boundingBox();
    const all = await page.getByRole("button", { name: "Expand all" }).last().boundingBox();

    expect(Math.abs(heading!.y + heading!.height / 2 - (all!.y + all!.height / 2))).toBeLessThan(3);
});

test("a linked member stays highlighted under its type's sticky header", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page
        .locator("button.type-link")
        .filter({ hasText: /^Task\.\u200B?Run$/ })
        .first()
        .click();

    const type = page.locator(".topic-type.visited");
    await expect(type).toHaveAttribute("data-stuck", "");
    await expect(type.locator(".code-label-short")).toHaveText("Task");

    // Longer than the three seconds the highlight used to last.
    await page.waitForTimeout(3500);

    const gap = await page.evaluate(() => {
        const [range] = [...(CSS.highlights.get("member-target") ?? [])] as Range[];
        const caption = document.querySelector(".topic-type.visited figcaption")!;
        return range ? range.getBoundingClientRect().top - caption.getBoundingClientRect().bottom : null;
    });

    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(30);

    await page.locator(".topic-type-bar-row button").first().click();
    await expect.poll(() => page.evaluate(() => CSS.highlights.has("member-target"))).toBe(false);
});
