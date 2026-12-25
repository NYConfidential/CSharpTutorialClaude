/** A type's header sticks under the "Type definitions" header while the type is read. */

/** Where on the screen a type's header sticks: just under the area's header. */
export function stickyLine(type: Element): number {
    const head = type.closest(".topic-types")?.querySelector<HTMLElement>(".topic-types-head");

    if (!head) {
        return 0;
    }

    const main = type.closest("main");
    const paneScrolls = main && getComputedStyle(main).overflowY !== "visible";
    const top = paneScrolls ? main.getBoundingClientRect().top : parseFloat(getComputedStyle(head).top) || 0;

    return top + head.offsetHeight;
}

/** Scrolls whatever scrolls the page: the lesson pane beside the menu, or the window on a phone. */
export function scrollPage(type: Element, top: number) {
    const main = type.closest("main");

    if (main && getComputedStyle(main).overflowY !== "visible") {
        main.scrollBy({ top });
    } else {
        window.scrollBy({ top });
    }
}

function captionHeight(type: Element): number {
    return type.querySelector<HTMLElement>("figcaption")?.offsetHeight ?? 0;
}

/** Brings a type to the top: an open one far enough that its header is stuck, a closed one just under the area's. */
export function scrollToType(type: Element, open: boolean) {
    scrollPage(type, type.getBoundingClientRect().top - stickyLine(type) + (open ? 2 : 0));
}

/** Scrolls an open type's definition to just under its stuck header. */
export function scrollToDefinition(type: Element) {
    const code = type.querySelector("pre.code-island")?.getBoundingClientRect().top;

    if (code !== undefined) {
        scrollPage(type, code - stickyLine(type) - captionHeight(type) - 2);
    }
}
