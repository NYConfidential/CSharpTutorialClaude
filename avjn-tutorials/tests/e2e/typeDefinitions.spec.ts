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
    await expect(type.locator("figcaption button.code-label")).toContainText("Tasks: \u200bTask");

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

test("the bottom buttons hide only the description or only the code", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page.getByRole("button", { name: "Type definitions" }).click();

    const type = page.locator(".topic-type").first();
    const header = type.locator("figcaption button.code-label");
    const description = type.locator(".type-description-text");
    const code = type.locator("pre.code-island").last();
    const bar = page.locator(".topic-type-bar-row");

    await header.click();
    await expect(description).toBeVisible();
    await expect(code).toBeVisible();

    await bar.getByRole("button", { name: "Hide description" }).click();
    await expect(description).toBeHidden();
    await expect(code).toBeVisible();

    await bar.getByRole("button", { name: "Show description" }).click();
    await bar.getByRole("button", { name: "Hide code" }).click();
    await expect(description).toBeVisible();
    await expect(code).toBeHidden();
    await expect(header).toHaveAttribute("aria-expanded", "true");

    // A tap on the header closes all of the type, and the next one opens all of it.
    await header.click();
    await expect(header).toHaveAttribute("aria-expanded", "false");
    await header.click();
    await expect(description).toBeVisible();
    await expect(code).toBeVisible();
});

test("the bottom buttons fit on one row", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page
        .locator("button.type-link")
        .filter({ hasText: /^Task\.\u200B?Run$/ })
        .first()
        .click();

    const buttons = page.locator(".topic-type-bar-row button");
    await expect(buttons).toHaveCount(3);
    const boxes = await buttons.evaluateAll((all) => all.map((button) => button.getBoundingClientRect().toJSON()));

    for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(page.viewportSize()!.width);
        expect(box.height).toBeLessThan(60);
    }
});

test("a tapped type opens at the top, closes there, and closes the one before it", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page.getByRole("button", { name: "Type definitions" }).click();

    const types = page.locator(".topic-type");
    const header = (i: number) => types.nth(i).locator("figcaption button.code-label");

    /** How far below the "Type definitions" header a type starts. */
    const below = (i: number) =>
        types.nth(i).evaluate((type) => {
            const head = type.closest(".topic-types")!.querySelector(".topic-types-head")!;
            return type.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
        });

    const atTheTop = async (i: number) => {
        await expect.poll(() => below(i)).toBeGreaterThanOrEqual(-4);
        await expect.poll(() => below(i)).toBeLessThan(10);
    };

    await header(1).click();
    await expect(header(1)).toHaveAttribute("aria-expanded", "true");
    await expect(types.nth(1)).toHaveAttribute("data-stuck", "");
    await atTheTop(1);

    await header(1).click();
    await expect(header(1)).toHaveAttribute("aria-expanded", "false");
    await atTheTop(1);

    await header(1).click();
    await expect(header(1)).toHaveAttribute("aria-expanded", "true");
    await header(2).click();
    await expect(header(1)).toHaveAttribute("aria-expanded", "false");
    await expect(header(2)).toHaveAttribute("aria-expanded", "true");
    await atTheTop(2);
});
