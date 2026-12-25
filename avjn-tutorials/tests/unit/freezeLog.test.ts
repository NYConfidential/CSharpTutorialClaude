import { formatLog } from "../../src/features/freezeLog/log";
import { createWatch } from "../../src/features/freezeLog/watch";
import { describe, expect, it } from "vitest";

describe("freeze watch", () => {
    it("notes a freeze, lengthens it, and marks the recovery", () => {
        const watch = createWatch(0);
        watch.beat("code", 500, "#/7.1.1");
        watch.beat("screen", 500, "#/7.1.1");
        expect(watch.check(1000)).toBeNull();
        expect(watch.check(3000)?.text).toBe("App code stuck on #/7.1.1 for 2.5s, not recovered yet");
        watch.beat("code", 6500, "#/7");
        expect(watch.check(6600)?.text).toBe("App code stuck on #/7.1.1 for 6.0s, then recovered");
    });

    it("says nothing while the app is hidden", () => {
        const watch = createWatch(0);
        watch.setVisible(false, 100);
        expect(watch.check(60_000)).toBeNull();
    });

    it("puts the latest visit first in the copied text", () => {
        const visit = (id: number) => ({ id, device: `phone ${id}`, taps: [], problems: [] });
        const text = formatLog([visit(1), visit(2)]);
        expect(text.indexOf("phone 2")).toBeLessThan(text.indexOf("phone 1"));
    });
});
