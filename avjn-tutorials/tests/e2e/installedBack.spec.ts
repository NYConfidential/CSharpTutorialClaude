import { expect, openMenu, openPlace, test } from "./fixtures";
import type { Page } from "@playwright/test";

/** Makes the page believe it runs as the installed app. */
async function asInstalled(page: Page) {
    await page.addInitScript(() => {
        const real = window.matchMedia.bind(window);
        window.matchMedia = (query) =>
            query === "(display-mode: standalone)" ? ({ matches: true } as MediaQueryList) : real(query);
    });
}

/** What shows: the address, the page's heading and whether the menu is open. */
async function shows(page: Page) {
    await page.waitForTimeout(250);
    const heading = await page.locator(".app-main h2").first().textContent();
    return `${await page.evaluate(() => window.location.hash)} | ${heading} | ${await page.locator("#app-sidebar").isVisible()}`;
}

async function back(page: Page) {
    await page.evaluate(() => window.history.back());
    return shows(page);
}

/** Picks down and up through a module, then presses Back until the first place, noting what each press shows. */
async function walk(page: Page, reload: boolean) {
    const tap = async (selector: string) => {
        await page.locator(selector).first().click();
        await page.waitForTimeout(150);
    };

    await openPlace(page, "7");

    for (let i = 0; i < 3; i++) {
        await tap(".topic-open");
        await tap(".topic-open");
        await tap(".breadcrumb .head-title");
    }

    await tap(".topic-open");
    await tap(".topic-open");

    if (reload) {
        await page.reload();
        await expect(page.locator(".app-main .lesson-page")).toBeVisible();
    }

    const seen = [];

    for (let i = 0; i < 6; i++) {
        seen.push(await back(page));
    }

    return seen;
}

for (const reload of [false, true]) {
    test(`installed app: Back shows what it shows in a browser tab${reload ? ", also after a reload" : ""}`, async ({
        page,
        context,
    }) => {
        const inBrowser = await walk(page, reload);

        const app = await context.newPage();
        await asInstalled(app);
        const installed = await walk(app, reload);

        expect(installed).toEqual(inBrowser);
    });
}

test("installed app: picks add one browser step in all", async ({ page }) => {
    await asInstalled(page);
    await openPlace(page, "7");
    const before = await page.evaluate(() => window.history.length);

    for (let i = 0; i < 6; i++) {
        await page.locator(".topic-open").first().click();
        await page.locator(".topic-open").first().click();
        await page.locator(".breadcrumb .head-title").first().click();
    }

    expect(await page.evaluate(() => window.history.length)).toBe(before + 1);
});

test("installed app: the Back badge after a cross-reference returns to the link's page", async ({ page }) => {
    await asInstalled(page);
    await openPlace(page, "7.1.1");
    const link = page.locator(".app-main .ref-link").first();
    test.skip((await link.count()) === 0, "no cross-reference on this page");
    await link.click();
    await expect(page).not.toHaveURL(/#\/7\.1\.1$/);
    await page.locator(".ref-back").click();
    await expect(page).toHaveURL(/#\/7\.1\.1$/);
});

for (const installed of [false, true]) {
    const where = installed ? "installed app" : "browser tab";

    test(`${where}: Back goes from a topic to its lesson, then the module`, async ({ page }) => {
        if (installed) {
            await asInstalled(page);
        }

        await openPlace(page, "7");
        await page.locator(".topic-open").first().click();
        await page.locator(".topic-open").first().click();
        await expect(page).toHaveURL(/#\/7\.1\.1$/);

        expect(await back(page)).toContain("#/7.1 | L1");
        await expect(page.locator(".app-main .topic-open").first()).toBeVisible();
        expect(await back(page)).toContain("#/7 | M7");
        await expect(page.locator(".app-main .topic-open").first()).toBeVisible();
    });

    test(`${where}: after a pick in the menu, pages retrace and then Back finds the menu`, async ({ page }) => {
        if (installed) {
            await asInstalled(page);
        }

        await openPlace(page, "7");
        await openMenu(page);
        await page.locator('[role=treeitem][data-id="2"] > .tree-row .tree-title').click();
        await page.locator(".app-main .topic-open").first().click();
        await page.locator(".app-main .topic-open").first().click();
        await expect(page).toHaveURL(/#\/2\.1\.1$/);

        expect(await back(page)).toContain("#/2.1 | L1");
        expect(await back(page)).toContain("#/2 | M2");
        // The pick from the menu: phones and tablets held upright show the menu again here.
        expect(await back(page)).toContain("| true");
    });
}
