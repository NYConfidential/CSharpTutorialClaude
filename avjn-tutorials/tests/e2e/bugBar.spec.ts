/** The "Bug found" bar, shown when the last deploy's tests failed. */
import { expect, openPlace, test } from "./fixtures.ts";
import type { Page } from "@playwright/test";

/** Answers for GitHub that the last finished run ended this way. */
async function lastRun(page: Page, id: number, conclusion: string) {
    await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { workflow_runs: [{ id, conclusion }] } }));
}

const bar = (page: Page) => page.getByText("Bug found, approve fix?");

test("Cancel closes the bar for that run, and a later failure shows it again", async ({ page }) => {
    await lastRun(page, 1, "failure");
    await openPlace(page, "2.1.1");
    await expect(bar(page)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(bar(page)).toBeHidden();

    await page.reload();
    await expect(page.locator(".app-main .lesson-page")).toBeVisible();
    await expect(bar(page)).toBeHidden();

    await lastRun(page, 2, "failure");
    await page.reload();
    await expect(bar(page)).toBeVisible();
});

test("OK opens the project chat with the approval copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await context.route("https://claude.ai/**", (route) => route.fulfill({ body: "chat" }));
    await lastRun(page, 1, "failure");
    await openPlace(page, "2.1.1");

    const chat = context.waitForEvent("page");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(await chat).toHaveURL(/claude\.ai\/code\/project\//);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Approve fix");
    await expect(bar(page)).toBeHidden();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator(".update-bar")).toHaveCount(0);
});

test("a passing run shows no bar", async ({ page }) => {
    await lastRun(page, 1, "success");
    await openPlace(page, "2.1.1");
    await expect(bar(page)).toBeHidden();
});
