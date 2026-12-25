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
