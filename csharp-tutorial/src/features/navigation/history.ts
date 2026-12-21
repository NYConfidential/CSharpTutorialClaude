/**
 * The browser's history follows the reader's navigation, so Back and Forward (the browser's buttons, a mouse's side
 * buttons, Alt+Left and Alt+Right, a swipe) step through the places they picked.
 *
 * A place is what a deep link names: a lesson, topic or section, an example, a module's Quizzes or Interview Questions
 * page, one quiz, or one question. Each deliberate move to a new place pushes an entry whose address is that place's
 * deep link ("#/13.5.2.1"): a pick in the contents menu, a "Review" link, starting a quiz or going back to the list, a
 * deep link. Picking the place already showing makes no new entry. Scrolling never makes one: it only updates the
 * current entry, so Back goes to the previous pick rather than to every heading scrolled past.
 *
 * Each entry also keeps how far the reader had scrolled, which menu item the scrolling had highlighted, and the state
 * of the page that a reader would expect to come back to: a quiz's chosen answers and result, the Interview Questions
 * filter and opened answers. Back and Forward bring them back; a fresh pick starts the page anew.
 */

import {
    anchorSelected,
    assessmentAnchorSelected,
    assessmentSelected,
    type CurriculumState,
    lessonSelected,
    locationPath,
    locationRestored,
    nodeSelected,
    quizOpened,
} from "../curriculum/curriculumSlice";
import { parseDeepLink } from "../discuss/deepLinks";
import { readScroll, type SavedScroll } from "./scrollPosition";
import type { Middleware } from "@reduxjs/toolkit";

/** Marks the history entries this app wrote, as opposed to ones the browser made for a hash typed in the address bar. */
const MARK = "csharp-tutorial:place";
/** How long scrolling has to settle before the position is written to the current entry. */
const SAVE_DELAY_MS = 200;

interface Entry {
    [MARK]: true;
    /** The place's deep-link path, e.g. "13.5.2.1"; "" before anything is picked. */
    path: string;
    activeNodeId: string | null;
    scroll: SavedScroll | null;
    /** Page state kept with this visit, by a key the page chooses, e.g. "quiz:13-quiz-2". */
    data: Record<string, unknown>;
}

const NAVIGATIONS = [lessonSelected, nodeSelected, anchorSelected, assessmentSelected, assessmentAnchorSelected, quizOpened];

function currentEntry(): Entry | null {
    const state = window.history.state as Partial<Entry> | null;
    return state && state[MARK] ? (state as Entry) : null;
}

function addressOf(path: string): string {
    const { pathname, search } = window.location;
    return `${pathname}${search}${path ? `#/${path}` : ""}`;
}

function newEntry(path: string, activeNodeId: string | null): Entry {
    return { [MARK]: true, path, activeNodeId, scroll: null, data: {} };
}

function writeCurrent(changes: Partial<Entry>) {
    const entry = currentEntry();

    if (entry) {
        window.history.replaceState({ ...entry, ...changes }, "");
    }
}

let saveTimer = 0;
let latestActiveNodeId: string | null = null;

/** Writes the scroll position and highlighted menu item to the current entry, at once. */
function saveNow() {
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    const scroll = readScroll();

    // On phones the menu sits above the lesson. Scrolled up into it, the reader is picking, not reading: keep the
    // place they were reading at.
    if (scroll && scroll.stacked && scroll.top < 0) {
        writeCurrent({ activeNodeId: latestActiveNodeId });
    } else {
        writeCurrent({ scroll, activeNodeId: latestActiveNodeId });
    }
}

function saveSoon() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, SAVE_DELAY_MS);
}

/** Page state kept with the current visit, if the reader is back on it by Back or Forward or a reload. */
export function readVisitData<T>(key: string): T | undefined {
    return currentEntry()?.data[key] as T | undefined;
}

/** Keeps page state with the current visit, so Back or Forward to it brings it back. */
export function writeVisitData(key: string, value: unknown) {
    const entry = currentEntry();

    if (entry) {
        writeCurrent({ data: { ...entry.data, [key]: value } });
    }
}

/** Closes the full-screen view that is open over the page, if one is. */
let closeOverlay: (() => void) | null = null;

/**
 * Opens a view over the page, such as a full-screen code example, as a step of its own in the browser's history, so
 * Back closes it rather than leaving the place. The step keeps the place's address and scroll position. Returns
 * dismiss, which closes the view by going Back, and release, for when the view goes away by itself.
 */
export function openOverlay(close: () => void): { dismiss: () => void; release: () => void } {
    saveNow();
    const entry = currentEntry();

    if (entry) {
        window.history.pushState({ ...entry }, "", window.location.href);
    }

    let open = true;

    const own = () => {
        open = false;
        close();
    };

    closeOverlay = own;

    return {
        dismiss: () => {
            if (!open) {
                return;
            }
            if (entry && closeOverlay === own) {
                window.history.back();
            } else {
                closeOverlay = closeOverlay === own ? null : closeOverlay;
                own();
            }
        },
        release: () => {
            open = false;
            if (closeOverlay === own) {
                closeOverlay = null;
            }
        },
    };
}

/**
 * Pushes a history entry after each deliberate move to a new place. Before it, the place being left gets its final
 * scroll position, so Back returns to exactly where the reader was.
 */
export const historyMiddleware: Middleware<object, { curriculum: CurriculumState }> = (store) => (next) => (action) => {
    if (!NAVIGATIONS.some((creator) => creator.match(action))) {
        return next(action);
    }

    saveNow();
    const result = next(action);
    const { curriculum } = store.getState();
    const path = locationPath(curriculum);
    latestActiveNodeId = curriculum.activeNodeId;

    if (currentEntry()?.path === path) {
        // The same place again: it scrolls back to the item, but Back shouldn't need two presses to leave it.
        window.history.replaceState(newEntry(path, curriculum.activeNodeId), "", addressOf(path));
    } else {
        window.history.pushState(newEntry(path, curriculum.activeNodeId), "", addressOf(path));
    }

    return result;
};

interface HistoryStore {
    getState: () => { curriculum: CurriculumState };
    dispatch: (action: ReturnType<typeof locationRestored>) => unknown;
    subscribe: (listener: () => void) => () => void;
}

/** The path in the address bar, when it is a place; a stale or mistyped hash counts as none. */
function pathInAddress(): string {
    const hash = window.location.hash;
    return parseDeepLink(hash) ? decodeURIComponent(hash.slice(2)) : "";
}

/**
 * Opens the place in the address when the app loads, and follows Back, Forward and hashes typed or opened while it
 * runs, such as a Discuss with Claude return link. Returns a cleanup.
 */
export function startHistory(store: HistoryStore): () => void {
    window.history.scrollRestoration = "manual";

    let arrivedAt = "";

    // Show the place the address names. Each entry is stamped once, so it can carry scroll position and page state.
    function arrive() {
        arrivedAt = window.location.href;
        window.clearTimeout(saveTimer);
        saveTimer = 0;

        const entry = currentEntry();
        const path = pathInAddress();

        if (entry && entry.path === path) {
            // Back, Forward, or a reload: put everything back as it was.
            store.dispatch(locationRestored({ path, activeNodeId: entry.activeNodeId, scroll: entry.scroll }));
        } else {
            // A new address: a deep link opened cold, or a hash typed or followed while the app runs.
            window.history.replaceState(newEntry(path, null), "", addressOf(path));

            if (path || locationPath(store.getState().curriculum)) {
                store.dispatch(locationRestored({ path }));
            }
        }

        latestActiveNodeId = store.getState().curriculum.activeNodeId;
        writeCurrent({ activeNodeId: latestActiveNodeId });
    }

    // Scrolling only updates the current entry; it never adds one.
    let lastActive = store.getState().curriculum.activeNodeId;

    const unsubscribe = store.subscribe(() => {
        const active = store.getState().curriculum.activeNodeId;

        if (active !== lastActive) {
            lastActive = active;
            latestActiveNodeId = active;
            saveSoon();
        }
    });

    function onScroll(e: Event) {
        const target = e.target;

        // The menu's own scrolling isn't part of the place, nor is a full-screen view's.
        if (target instanceof HTMLElement && target.closest(".app-sidebar, .code-fullscreen")) {
            return;
        }

        saveSoon();
    }

    // Back from a full-screen view lands on the same place, which is still showing: only the view closes. A jump further
    // back, from the browser's history list, closes it and goes there too.
    function onPopState() {
        if (closeOverlay) {
            const close = closeOverlay;
            closeOverlay = null;
            close();

            if (pathInAddress() === locationPath(store.getState().curriculum)) {
                arrivedAt = window.location.href;
                return;
            }
        }
        arrive();
    }

    // Browsers send a popstate, and then a hashchange too when the hash differs; act on the first of the two only.
    function onHashChange() {
        if (window.location.href !== arrivedAt) {
            arrive();
        }
    }

    arrive();
    window.addEventListener("popstate", onPopState);
    window.addEventListener("hashchange", onHashChange);
    // Scroll events don't bubble, so listen in the capture phase to hear the lesson pane as well as the page.
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("pagehide", saveNow);

    return () => {
        unsubscribe();
        window.clearTimeout(saveTimer);
        window.removeEventListener("popstate", onPopState);
        window.removeEventListener("hashchange", onHashChange);
        document.removeEventListener("scroll", onScroll, { capture: true });
        window.removeEventListener("pagehide", saveNow);
    };
}
