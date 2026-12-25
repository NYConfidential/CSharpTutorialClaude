/** The badges with a bracket on one page are one width with their text in the middle, their titles start at one spot,
 * and the titles in a list are bold. */
import { readCurriculum } from "../outlines.ts";
import { expect, test } from "./fixtures.ts";

const [first] = readCurriculum("csharp").modules;

const places = [
    { name: "a module's page", id: first.id },
    { name: "a lesson's page", id: first.lessons[0].id },
];

for (const place of places) {
    test(`badges line up: ${place.name}`, async ({ page }) => {
        await page.goto(`/?tutorial=csharp#/${place.id}`);
        await expect(page.locator(".app-main .topic-open").first()).toBeVisible();

        const columns = () =>
            page.evaluate(() => {
                const badges = [...document.querySelectorAll(".app-main .lesson-page .level-menu")];
                const titles = [...document.querySelectorAll(".app-main .lesson-page .level-menu + *")];
                const distinct = (values: number[]) => new Set(values.map((value) => Math.round(value))).size;

                return {
                    widths: distinct(badges.map((badge) => badge.getBoundingClientRect().width)),
                    lefts: distinct(badges.map((badge) => badge.getBoundingClientRect().left)),
                    titles: distinct(titles.map((title) => title.getBoundingClientRect().left)),
                };
            });

        await expect.poll(columns).toEqual({ widths: 1, lefts: 1, titles: 1 });

        for (const badge of await page.locator(".app-main .lesson-page .level-menu").all()) {
            await expect(badge).toHaveCSS("justify-content", "center");
        }

        for (const title of await page.locator(".app-main .topic-open").all()) {
            await expect(title).toHaveCSS("font-weight", "700");
        }
    });
}
