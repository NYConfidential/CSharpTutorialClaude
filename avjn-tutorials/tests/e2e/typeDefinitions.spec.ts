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
        const caption = document.querySelector(".topic-type.visited .type-description > button")!;
        return range ? range.getBoundingClientRect().top - caption.getBoundingClientRect().bottom : null;
    });

    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(30);

    await page.locator(".topic-type-bar-row button").first().click();
    await expect.poll(() => page.evaluate(() => CSS.highlights.has("member-target"))).toBe(false);
});

test("the Description bar stays under the type's header and hides or shows the description", async ({ page }) => {
    await page.goto("/#/13.7.1");
    await page.getByRole("button", { name: "Type definitions" }).click();

    const type = page.locator(".topic-type").first();
    const header = type.locator("figcaption button.code-label");
    const bar = type.getByRole("button", { name: "Description", exact: true });
    const text = type.locator(".type-description-text");

    /** How far the bar is below the type's header. */
    const below = () =>
        type.evaluate((element) => {
            const caption = element.querySelector("figcaption")!.getBoundingClientRect();
            return element.querySelector(".type-description > button")!.getBoundingClientRect().top - caption.bottom;
        });

    await header.click();
    await expect(text).toBeVisible();
    await expect(page.locator(".topic-type-bar-row")).toHaveCount(0);

    // A tap while the text shows hides it, and the next one brings it back.
    await bar.click();
    await expect(text).toBeHidden();
    await bar.click();
    await expect(text).toBeVisible();

    // Scrolled past, the description closes by itself and the code moves only as far as it was scrolled.
    const code = type.locator("pre.code-island").first();
    const codeTop = () => code.evaluate((element) => element.getBoundingClientRect().top);
    const before = await codeTop();
    await type.evaluate((element) => {
        const main = element.closest("main")!;
        const scroller = getComputedStyle(main).overflowY === "visible" ? window : main;
        scroller.scrollBy({ top: 1500 });
    });
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(text).toBeHidden();
    await page.waitForTimeout(300);
    const hidden = before - (await codeTop());
    expect(Math.abs(hidden - 1500)).toBeLessThan(3);
    await expect.poll(below).toBeLessThan(8);
    await expect(bar).toBeInViewport();

    // The next tap opens it again and brings its start under the bar, where it stays open.
    await bar.click();
    await expect(text).toBeInViewport();
    await page.waitForTimeout(300);
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect.poll(below).toBeLessThan(8);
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
