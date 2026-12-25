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

test("a tap on a stuck type header hides the description and shows the definition from its top", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page
        .locator("button.type-link")
        .filter({ hasText: /^Task\.\u200B?Run$/ })
        .first()
        .click();

    const type = page.locator(".topic-type.visited");
    const header = type.locator("figcaption button.code-label");
    const description = type.locator(".type-description-text");

    const gap = (selector: string) =>
        type.evaluate((element, inside) => {
            const caption = element.querySelector("figcaption")!.getBoundingClientRect();
            return element.querySelector(inside)!.getBoundingClientRect().top - caption.bottom;
        }, selector);

    await expect(type).toHaveAttribute("data-stuck", "");
    await header.click();
    await expect(description).toBeHidden();
    await expect.poll(() => gap("pre.code-island")).toBeGreaterThanOrEqual(0);
    await expect.poll(() => gap("pre.code-island")).toBeLessThan(30);

    await expect(type).toHaveAttribute("data-stuck", "");
    await header.click();
    await expect(description).toBeVisible();
    await expect.poll(() => gap(".type-description")).toBeGreaterThanOrEqual(-4);
    await expect.poll(() => gap(".type-description")).toBeLessThan(30);
    await expect(type).toHaveAttribute("data-stuck", "");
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
