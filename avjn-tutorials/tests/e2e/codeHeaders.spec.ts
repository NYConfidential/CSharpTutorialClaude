/** An example's or exercise's header has the font of its subsection's title, at every subsection size in Options. */
import { expect, openPlace, test } from "./fixtures.ts";

test("example and exercise headers match the subsection title", async ({ page }) => {
    await openPlace(page, "3.2.2.1.2");
    const subsection = page.locator('article[id="3.2.2.1.2"]');
    const labels = subsection.locator("figcaption .code-label.disclosure");
    await expect(labels.first()).toBeVisible();

    const read = () =>
        subsection.evaluate((part) => {
            const font = (element: Element) => {
                const style = getComputedStyle(element);

                return `${style.fontSize} ${style.fontWeight} ${style.lineHeight} ${style.fontFamily}`;
            };

            return {
                title: font(part.querySelector(":scope > header h4")!),
                labels: [...part.querySelectorAll("figcaption .code-label.disclosure")].map(font),
                overflow: document.documentElement.scrollWidth - innerWidth,
            };
        });

    for (const scale of ["1", "1.5"]) {
        await subsection.evaluate((part, value) => (part as HTMLElement).style.setProperty("--head-5", value), scale);
        const { title, labels: found, overflow } = await read();

        expect(found.length).toBeGreaterThan(0);
        expect(found).toEqual(found.map(() => title));
        expect(overflow).toBeLessThanOrEqual(0);
    }
});

/** Every header bar's round buttons are one size, centred in it, and type names use the Type definitions font. */
test("header bars are uniform and centred", async ({ page }) => {
    await openPlace(page, "3.2.2.1.2");
    const names = page.locator(".topic-type figcaption .code-label.disclosure");
    const toggle = page.locator(".topic-types-toggle");

    if ((await toggle.getAttribute("aria-expanded")) === "false") {
        await toggle.click();
    }

    await expect(names.first()).toBeVisible();

    const font = (element: Element) => {
        const style = getComputedStyle(element);

        return `${style.fontSize} ${style.fontWeight} ${style.fontFamily}`;
    };

    expect(await names.first().evaluate(font)).toBe(await toggle.evaluate(font));

    const buttons = await page
        .locator(".lesson-page :is(figcaption, .subsection > header) :is(.discuss-button, .full-screen-button, .listen-button)")
        .evaluateAll((all) =>
            all
                .filter((button) => button.getClientRects().length > 0)
                .map((button) => {
                    const own = button.getBoundingClientRect();
                    const bar = button.closest("figcaption, header")!.getBoundingClientRect();

                    return { width: own.width, height: own.height, off: own.top - bar.top - (bar.bottom - own.bottom) };
                }),
        );

    expect(new Set(buttons.map((button) => `${button.width}x${button.height}`)).size).toBe(1);
    // A bar's bottom border makes its two margins differ by that border alone.
    expect(Math.max(...buttons.map((button) => Math.abs(button.off)))).toBeLessThanOrEqual(1.5);
});
