/** PREVIEW ONLY: one topic (8.2.1 Value Tuples) shows its types once, at the top of the page. */

import { openOverlay } from "../navigation/history";

export const PREVIEW_TOPIC = "8.2.1";

export function typeAnchorId(type: string): string {
    return `${PREVIEW_TOPIC}-type-${type.replace(/[^A-Za-z0-9]+/g, "-")}`;
}

/** Names as the prose writes them, and the type each one means. */
export const PROSE_TYPES: Record<string, string> = {
    "System.ValueTuple": "ValueTuple<T1, T2>",
};

export interface TypeVisit {
    anchorId: string;
    /** The subsection the reader came from. */
    from: string;
    /** Returns to the link that was tapped, where it was on the screen. */
    back: () => void;
}

let listener: (visit: TypeVisit | null) => void = () => {};

export function onTypeVisit(next: (visit: TypeVisit | null) => void) {
    listener = next;
}

/** Jumps to a type in the topic's area, remembering where the link was. Browser Back returns too. */
export function visitType(type: string, from: string, link: HTMLElement) {
    const anchorId = typeAnchorId(type);
    const offset = link.getBoundingClientRect().top;
    const target = document.getElementById(anchorId);
    const area = target?.closest("details");

    if (!target) {
        return;
    }

    if (area) {
        area.open = true;
    }

    const { dismiss } = openOverlay(() => {
        listener(null);
        window.requestAnimationFrame(() => {
            link.scrollIntoView({ block: "start" });
            const moved = link.getBoundingClientRect().top - offset;
            const main = link.closest("main");

            if (main && getComputedStyle(main).overflowY !== "visible") {
                main.scrollBy({ top: moved });
            } else {
                window.scrollBy({ top: moved });
            }
            link.focus({ preventScroll: true });
        });
    });

    listener({ anchorId, from, back: dismiss });
    window.requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
}
