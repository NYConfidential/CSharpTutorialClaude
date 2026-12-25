/**
 * A type's header sticks under the "Type definitions" header while its code is read. Stuck, it shows only the type's
 * name, so that it takes one row.
 */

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

/** Whether an open type still shows its Description from the top: the reader has not scrolled into the type. */
export function atStart(type: Element): boolean {
    const about = type.querySelector(".type-description")?.getBoundingClientRect().top ?? 0;
    return about >= stickyLine(type) + captionHeight(type) - 12;
}

/** Brings a type to the top: an open one far enough that its header is stuck, a closed one just under the area's. */
export function scrollToType(type: Element, open: boolean) {
    scrollPage(type, type.getBoundingClientRect().top - stickyLine(type) + (open ? 2 : 0));
}

/** Scrolls an open type's definition to just under its stuck header. */
export function scrollToDefinition(type: Element) {
    setStuck(type, true);
    const code = type.querySelector("pre.code-island")?.getBoundingClientRect().top;

    if (code !== undefined) {
        scrollPage(type, code - stickyLine(type) - captionHeight(type) - 2);
    }
}

/** Shortens or restores a type's header. The space the shorter one frees stays below it, so the code does not move. */
export function setStuck(type: Element, stuck: boolean) {
    const caption = type.querySelector<HTMLElement>("figcaption");

    if (!caption || type.hasAttribute("data-stuck") === stuck) {
        return;
    }

    if (!stuck) {
        type.removeAttribute("data-stuck");
        caption.style.marginBottom = "";
        return;
    }

    const full = caption.offsetHeight;
    type.setAttribute("data-stuck", "");
    caption.style.marginBottom = `calc(6px + ${full - caption.offsetHeight}px)`;
}
