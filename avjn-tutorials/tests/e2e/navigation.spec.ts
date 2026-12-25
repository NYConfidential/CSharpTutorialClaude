/** Module and lesson pages, and the Next block, on every screen size. */
import { readCurriculum } from "../outlines.ts";
import { expect, openMenu, openPlace, test } from "./fixtures.ts";

const [first, second] = readCurriculum("csharp").modules;
const [lesson, nextLesson] = first.lessons;

test("a module's page lists its lessons, and a lesson opens its topics", async ({ page }) => {
    await openPlace(page, first.id);
    const cards = page.locator(".app-main .topic-open");

    await expect(cards).toHaveText(first.lessons.map((l) => l.title));
    await expect(page.getByRole("navigation", { name: "Next page" })).toHaveCount(0);

    await cards.first().click();
    await expect(cards).toHaveText(lesson.topics.map((t) => t.title));
    await expect(page.getByRole("navigation", { name: "Next page" })).toHaveCount(0);
});

test("tapping the same lesson again and again neither hangs nor loops", async ({ page }) => {
    await openPlace(page, first.id);

    for (let i = 0; i < 4; i++) {
        await openMenu(page);
        const row = page.locator(`[data-id="${lesson.id}"] > .tree-row`);

        if (!(await row.isVisible())) {
            await page.locator(`[data-id="${first.id}"] > .tree-row .tree-toggle`).click();
        }

        await row.locator(".tree-title").click();
        await expect(page.locator(".app-main .topic-open")).toHaveText(lesson.topics.map((t) => t.title));
    }

    // A page stuck in a loop answers nothing, or keeps changing its address.
    const before = await page.evaluate(() => [window.location.href, window.history.length]);
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => [window.location.href, window.history.length])).toEqual(before);
});

const steps = [
    { name: "topic", from: lesson.topics[0].id, badge: "T2", title: lesson.topics[1].title, to: lesson.topics[1].id },
    { name: "lesson", from: lesson.topics.at(-1)!.id, badge: "L2", title: nextLesson.title, to: nextLesson.id },
    { name: "module", from: first.lessons.at(-1)!.topics.at(-1)!.id, badge: "M2", title: second.title, to: second.id },
];

for (const step of steps) {
    test(`Next block: the next ${step.name} shows that ${step.name} only`, async ({ page }) => {
        await openPlace(page, step.from);
        const next = page.getByRole("navigation", { name: "Next page" }).getByRole("button");

        // The badge and title and nothing else.
        await expect(next).toHaveText(new RegExp(`^${step.badge}\\s*${escape(step.title)}$`));
        await next.scrollIntoViewIfNeeded();
        expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(44);

        await next.click();
        await expect(page).toHaveURL(new RegExp(`#/${escape(step.to)}$`));
    });
}

function escape(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
