import { expect, test } from "./fixtures";

test("Options fills a narrow screen and keeps its tabs in view", async ({ page }) => {
    const { width, height } = page.viewportSize()!;
    test.skip(width > 800, "On a desktop Options is a window.");
    await page.goto("/");
    await page.getByRole("button", { name: "Options" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Options" });

    expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });

    const tabs = dialog.getByRole("tab");
    const rows = new Set(await tabs.evaluateAll((all) => all.map((tab) => Math.round(tab.getBoundingClientRect().top))));
    expect(rows.size).toBeLessThanOrEqual(2);

    const before = await tabs.first().boundingBox();
    await dialog.locator(".dialog-body").evaluate((body) => body.scrollTo({ top: 600 }));
    expect(await tabs.first().boundingBox()).toEqual(before);
});
