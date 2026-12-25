import { STACKED_QUERY } from "../layout/useSidebarWidth";

/** How far the reader had scrolled into the lesson or page, kept with each place in the browser's history. */
export interface SavedScroll {
    top: number;
    /** Whether the phone layout was showing, where the whole page scrolls rather than the lesson pane. */
    stacked: boolean;
}

function mainElement(): HTMLElement | null {
    return document.querySelector<HTMLElement>(".app-main");
}

/** The lesson pane when it scrolls on its own (desktop), or null when the whole page does (phones). */
function paneScroller(main: HTMLElement): HTMLElement | null {
    return getComputedStyle(main).overflowY === "visible" ? null : main;
}

export function readScroll(): SavedScroll | null {
    const main = mainElement();

    if (!main || main.getClientRects().length === 0) {
        return null;
    }

    const pane = paneScroller(main);

    if (pane) {
        return { top: pane.scrollTop, stacked: false };
    }

    // On phones the menu can sit above the lesson, so measure from the lesson's top rather than the page's.
    const mainTop = main.getBoundingClientRect().top + window.scrollY;
    return { top: window.scrollY - mainTop, stacked: true };
}

/**
 * Scrolls back to a saved position and returns a cleanup. Returns null, leaving the page be, when the layout has changed
 * since, because the number would then point somewhere else; the caller shows the item from its top instead. The
 * scroll waits a frame, so it comes after anything the page's own effects scroll to as it opens, such as a quiz's title.
 */
export function restoreScroll(saved: SavedScroll): (() => void) | null {
    const main = mainElement();

    if (!main || saved.stacked !== window.matchMedia(STACKED_QUERY).matches) {
        return null;
    }

    const frame = window.requestAnimationFrame(() => {
        const pane = paneScroller(main);

        if (pane) {
            pane.scrollTop = saved.top;
        } else {
            window.scrollTo({ top: main.getBoundingClientRect().top + window.scrollY + saved.top });
        }
    });

    return () => window.cancelAnimationFrame(frame);
}
