/** The row of up badges at the end of a subsection, on every screen size. */
import { expect, openPlace, test } from "./fixtures.ts";

test("the up badges run the full width, one for each level", async ({ page, viewport }) => {
    await openPlace(page, "1.1.1");
    const end = page.locator(".app-main .subsection-end").first();
    const row = end.locator(".back-row");
    const badges = row.getByRole("button");

    await expect(badges).toHaveText([/^↑\s*M1$/, /^↑\s*L1$/, /^↑\s*T1$/, /^↑\s*S1$/, /^↑\s*Ss1\.1$/]);
    await row.scrollIntoViewIfNeeded();

    const box = (await row.boundingBox())!;
    const boxes = await Promise.all((await badges.all()).map(async (badge) => (await badge.boundingBox())!));

    // Nothing sticks out, and the first starts at the left edge.
    expect(boxes.filter((b) => b.x < box.x - 1 || b.x + b.width > box.x + box.width + 1)).toEqual([]);
    expect(Math.abs(boxes[0].x - box.x)).toBeLessThanOrEqual(1);

    // "The row wraps only on very narrow phones."
    if (viewport!.width >= 360) {
        expect(Math.abs(boxes.at(-1)!.x + boxes.at(-1)!.width - (box.x + box.width))).toBeLessThanOrEqual(1);
        expect(new Set(boxes.map((b) => Math.round(b.y))).size).toBe(1);
    }
});
