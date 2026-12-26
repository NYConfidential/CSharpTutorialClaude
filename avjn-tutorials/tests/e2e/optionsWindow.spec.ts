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

test("Row spacing sits above the Menu example, which follows it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Options" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Options" });
    await dialog.getByRole("tab", { name: "Menu" }).click();

    const slider = dialog.getByLabel("Row spacing");
    const preview = dialog.getByRole("img", { name: "Menu preview" });
    expect((await slider.boundingBox())!.y).toBeLessThan((await preview.boundingBox())!.y);

    const before = (await preview.boundingBox())!.height;
    for (let i = 0; i < 5; i++) {
        await dialog.getByRole("button", { name: "More space between menu rows" }).click();
    }
    expect((await preview.boundingBox())!.height).toBeGreaterThan(before);
});
