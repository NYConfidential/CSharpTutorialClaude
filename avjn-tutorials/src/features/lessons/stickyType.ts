import { uiZoom } from "../settings/uiZoom";

/** A type's header sticks under the "Type definitions" header while the type is read. */

/** Where on the screen a type's header sticks: just under the area's header. */
export function stickyLine(type: Element): number {
    const head = type.closest(".topic-types")?.querySelector<HTMLElement>(".topic-types-head");

    if (!head) {
        return 0;
    }

    const main = type.closest("main");
    const paneScrolls = main && getComputedStyle(main).overflowY !== "visible";
    const top = paneScrolls ? main.getBoundingClientRect().top : (parseFloat(getComputedStyle(head).top) || 0) * uiZoom();

    return top + head.offsetHeight * uiZoom();
}

/** Scrolls whatever scrolls the page: the lesson pane beside the menu, or the window on a phone. */
export function scrollPage(type: Element, top: number) {
    const main = type.closest("main");

    if (main && getComputedStyle(main).overflowY !== "visible") {
        main.scrollBy({ top: top / uiZoom() });
    } else {
        window.scrollBy({ top });
    }
}

/** How much of the screen a type's header and its Description's bar take once both are stuck. */
export function stuckHeight(type: Element): number {
    const parts = type.querySelectorAll<HTMLElement>("figcaption, .type-description > .disclosure");
    const bar = type.querySelector(".type-description > .disclosure");
    // The Description's bar stands a small gap below the header: its top margin.
    const gap = bar ? parseFloat(getComputedStyle(bar).marginTop) : 0;
    return [...parts].reduce((height, part) => height + part.offsetHeight, gap) * uiZoom();
}

/** Brings a type to the top: an open one far enough that its header is stuck, a closed one just under the area's. */
export function scrollToType(type: Element, open: boolean) {
    scrollPage(type, type.getBoundingClientRect().top - stickyLine(type) + (open ? 2 : 0));
}

/** Scrolls a part of an open type to just under its stuck header and Description bar. */
export function scrollToPart(type: Element, selector: string) {
    const top = type.querySelector(selector)?.getBoundingClientRect().top;

    if (top !== undefined) {
        scrollPage(type, top - stickyLine(type) - stuckHeight(type) - 2);
    }
}
