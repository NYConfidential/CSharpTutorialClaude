import { expect, openPlace, test } from "./fixtures";
import type { Page } from "@playwright/test";

/** Says a newer version is deployed, the way a page learns it when its tab is shown again. */
async function deploy(page: Page) {
    await page.route("**/version.json", (route) => route.fulfill({ json: { build: "newer" } }));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(page.getByRole("button", { name: "Refresh" }).first()).toBeVisible();
}

/** The Refresh button is on top, and the window starts below the bar. */
async function expectBarAbove(page: Page, window: string) {
    const refresh = page.locator(`${window} .update-bar button, body .update-bar button`).last();
    await refresh.click({ trial: true });
    const bar = (await page.locator(".update-bar").last().boundingBox())!;
    const box = (await page.locator(window).boundingBox())!;

    expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
}

test("the update bar stays above the Options window", async ({ page }) => {
    await openPlace(page, "2.1.1");
    await page.getByRole("button", { name: "Options" }).first().click();
    await expect(page.getByRole("dialog", { name: "Options" })).toBeVisible();
    await deploy(page);
    await expectBarAbove(page, "dialog.options[open]");
});

test("the update bar stays above the Quiz window", async ({ page }) => {
    await openPlace(page, "2.1.1");
    await page.getByRole("button", { name: /^Quiz/ }).first().click();
    await expect(page.locator(".practice-panel")).toBeVisible();
    await deploy(page);
    await expectBarAbove(page, ".practice-panel");
});

test("Set as default asks first", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Options" }).first().click();
    const options = page.getByRole("dialog", { name: "Options" });
    const smaller = options.getByRole("button", { name: "Smaller application text" });
    await smaller.click();
    const size = options.getByLabel("Font size", { exact: true });
    await expect(size).toHaveValue("95");

    const question = page.getByRole("dialog", { name: "Set as default?" });
    await options.getByRole("button", { name: "Set as default" }).click();
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(size).toHaveValue("95");

    await options.getByRole("button", { name: "Set as default" }).click();
    await question.getByRole("button", { name: "OK" }).click();
    await expect(size).toHaveValue("100");
});

test("Refresh opens the update history, which closes back to the page", async ({ page }) => {
    await openPlace(page, "2.1.1");
    await deploy(page);
    await page.getByRole("button", { name: "Refresh" }).first().click();

    const viewer = page.getByRole("dialog", { name: "Update history" });
    await viewer.locator(".dialog-footer").getByRole("button", { name: "Close" }).click();
    await expect(viewer).toBeHidden();
    await expect(page.getByRole("dialog")).toHaveCount(0);
});
