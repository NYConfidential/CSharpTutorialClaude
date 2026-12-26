import { expect, type Page, test as base } from "@playwright/test";

/** Every test also fails on an error thrown in the page. */
export const test = base.extend<{ pageErrors: string[] }>({
    // The page asks GitHub how the last deploy's tests went. Tests answer "no runs", or a real failure would add the
    // bar to every page under test.
    context: async ({ context }, provide) => {
        await context.route("https://api.github.com/**", (route) => route.fulfill({ json: { workflow_runs: [] } }));
        await provide(context);
    },
    pageErrors: [
        async ({ page }, use) => {
            const errors: string[] = [];
            page.on("pageerror", (error) => errors.push(error.message));
            await use(errors);
            expect(errors).toEqual([]);
        },
        { auto: true },
    ],
});

export { expect };

/** Opens a place by its deep link, e.g. "1.1.1", and waits for the app to show it. */
export async function openPlace(page: Page, id: string, tutorial = "csharp") {
    await page.goto(`/?tutorial=${tutorial}#/${id}`);
    await expect(page.locator(".app-main .lesson-page")).toBeVisible();
}

/** Opens the contents menu if a pick or the screen's size has hidden it. */
export async function openMenu(page: Page) {
    const sidebar = page.locator("#app-sidebar");

    if (!(await sidebar.isVisible())) {
        await page.getByRole("button", { name: "Contents menu", exact: true }).click();
    }

    await expect(sidebar).toBeVisible();
}
