/**
 * TEMPORARY (see log.ts). Decides from the page's heartbeats when it has stopped responding. "code" beats stop when a
 * script holds the page; "screen" beats stop when the script runs but nothing is being drawn.
 */

/** Silence this long counts as a freeze. */
export const STALL_MS = 2000;

export type Beat = "code" | "screen";

export function createWatch(now: number) {
    let last = { code: now, screen: now };
    let visible = true;
    let stall: { kind: Beat; since: number; page: string } | null = null;
    let page = "";

    function text(end: number, recovered: boolean): string {
        const seconds = ((end - stall!.since) / 1000).toFixed(1);
        const what = stall!.kind === "code" ? "App code stuck" : "Screen not drawing";
        return `${what} on ${stall!.page} for ${seconds}s, ${recovered ? "then recovered" : "not recovered yet"}`;
    }

    return {
        beat(kind: Beat, at: number, where: string) {
            last[kind] = at;
            page = where;
        },
        /** A hidden page pauses its timers, so silence then means nothing. */
        setVisible(value: boolean, at: number) {
            visible = value;
            last = { code: at, screen: at };
            stall = null;
        },
        /** The line to add, or to put in place of the last one of the same freeze; null when all is well. */
        check(at: number): { at: number; text: string } | null {
            if (!visible) {
                return null;
            }

            if (stall) {
                const recovered = last[stall.kind] > stall.since;
                const line = { at: stall.since, text: text(recovered ? last[stall.kind] : at, recovered) };

                if (recovered) {
                    stall = null;
                }

                return line;
            }

            const kind = (["code", "screen"] as const).find((k) => at - last[k] >= STALL_MS);

            if (!kind) {
                return null;
            }

            stall = { kind, since: last[kind], page };
            return { at: stall.since, text: text(at, false) };
        },
    };
}
