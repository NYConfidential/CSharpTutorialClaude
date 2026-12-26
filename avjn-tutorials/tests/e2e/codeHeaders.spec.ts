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
