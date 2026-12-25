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
 *
 * On phones a pick hides the contents menu, so the menu is a step of its own there: a pick from it leaves a menu step
 * behind. Back to that step opens the menu at the item the reader has scrolled to by now, over the same lesson, rather
 * than returning to what showed before the pick. Going on reading from there makes a new step, so the next Back finds
 * the menu again. Where the menu sits beside the lesson, a menu step is a place like any other.
 */

import {
    anchorSelected,
    assessmentAnchorSelected,
    assessmentSelected,
    type CurriculumState,
    locationPath,
    locationRestored,
    menuRevealRequested,
    nodeSelected,
    panelClosed,
    quizOpened,
} from "../curriculum/curriculumSlice";
import { parseDeepLink } from "../discuss/deepLinks";
import { PHONE_QUERY, STACKED_QUERY } from "../layout/useSidebarWidth";
import { readScroll, restoreScroll, type SavedScroll } from "./scrollPosition";
import type { Middleware } from "@reduxjs/toolkit";

/** Marks the history entries this app wrote, as opposed to ones the browser made for a hash typed in the address bar. */
const MARK = "csharp-tutorial:place";
/** How long scrolling has to settle before the position is written to the current entry. */
const SAVE_DELAY_MS = 200;

/**
 * TEMPORARY TEST (freeze on Android Chrome): while true, no step is added to the browser's history, so Back doesn't
 * step through places. To undo, set it to false or revert the commit.
 */
export const NO_BACK_STEPS: boolean = true;

/** Adds a step to the browser's history; during the test above it takes the place of the current one. */
function addStep(state: unknown, url: string) {
    if (NO_BACK_STEPS) {
        window.history.replaceState(state, "", url);
    } else {
        window.history.pushState(state, "", url);
    }
}

interface Entry {
    [MARK]: true;
    /** The place's deep-link path, e.g. "13.5.2.1"; "" before anything is picked. */
    path: string;
    activeNodeId: string | null;
    scroll: SavedScroll | null;
    /** Page state kept with this visit, by a key the page chooses, e.g. "quiz:13-quiz-2". */
    data: Record<string, unknown>;
    /** The contents menu as the reader left it by a pick on a phone. */
    menu?: boolean;
    /** Whether the step before this one is the contents menu it was picked from. */
    fromMenu?: boolean;
    /** The path of the step before this one, when the app pushed this one. */
    under?: string;
}

const NAVIGATIONS = [nodeSelected, anchorSelected, assessmentSelected, assessmentAnchorSelected, quizOpened];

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

/** The entry for what the app shows. When Back moves the browser off it, this still tells what the reader just left. */
let shown: Entry | null = null;
/** True while the reader is on the menu step that Back opened, until they pick something or go on reading. */
let atMenu = false;

function replaceEntry(entry: Entry) {
    shown = entry;
    window.history.replaceState(entry, "", addressOf(entry.path));
}

function pushEntry(entry: Entry) {
    shown = entry;
    addStep(entry, addressOf(entry.path));
}

function writeCurrent(changes: Partial<Entry>) {
    const entry = currentEntry();

    if (entry) {
        shown = { ...entry, ...changes };
        window.history.replaceState(shown, "");
    }
}

function isPhone(): boolean {
    return window.matchMedia(PHONE_QUERY).matches;
}

function isStacked(): boolean {
    return window.matchMedia(STACKED_QUERY).matches;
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
    // With the menu open on a phone there is no lesson to measure, so the place saved before stays.
    if (!scroll || (scroll.stacked && scroll.top < 0)) {
        writeCurrent({ activeNodeId: latestActiveNodeId });
    } else {
        writeCurrent({ scroll, activeNodeId: latestActiveNodeId });
    }
}

function saveSoon() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
        const scroll = atMenu ? readScroll() : null;

        // Scrolled down from the menu into the lesson: the reader is reading again, so Back should find the menu again.
        if (scroll && scroll.stacked && scroll.top >= 0) {
            stepIntoLesson();
        }

        saveNow();
    }, SAVE_DELAY_MS);
}

function stepIntoLesson() {
    const entry = currentEntry();
    atMenu = false;

    if (entry) {
        pushEntry({ ...entry, menu: false, fromMenu: true });
    }
}

/**
 * Call just before a pick from the contents menu. On phones it leaves a menu step for Back to return to, unless the
 * reader is on one already or is picking again the place they picked from the menu before.
 */
export function leaveMenuStep(pickedPath: string) {
    const entry = currentEntry();

    if (!entry || entry.menu || !isStacked() || (entry.fromMenu && entry.path === pickedPath)) {
        return;
    }

    saveNow();

    if (entry.path) {
        pushEntry({ ...currentEntry()!, menu: true, fromMenu: false });
    } else {
        // Nothing was showing but the menu, so this step is the menu already.
        writeCurrent({ menu: true });
    }
}

/** Set while the app runs: goes from a menu step back to its lesson. */
let returnToLesson: (() => void) | null = null;

/** Call just before the menu is opened by hand: on phones it hides the lesson, so the place in it is saved first. */
export function menuOpening() {
    saveNow();
}

/**
 * Call when the reader closes the menu by hand. If Back had opened it, this returns to the lesson where they left it, as
 * a new step. Else, on phones, it scrolls the lesson back to where it was.
 */
export function menuClosed() {
    if (atMenu) {
        returnToLesson?.();
        return;
    }

    const scroll = currentEntry()?.scroll;

    if (scroll && isPhone()) {
        restoreScroll(scroll);
    }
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

/** The link a cross-reference was followed from, kept with the place left so that coming back can show it again. */
interface Spot {
    /** ID of the element around the link, or "" for the whole content pane. */
    holder: string;
    /** Which of the holder's reference links it is. */
    index: number;
    /** Where the link was on the screen. */
    top: number;
}

/**
 * Follows a cross-reference: navigate goes to the place at `path`. The place left remembers the link, and the new one
 * remembers what to call the way back.
 */
export function followReference(path: string, backLabel: string, link: HTMLElement, navigate: () => void) {
    const holder = link.closest<HTMLElement>(".app-main [id]");
    const links = [...(holder ?? document).querySelectorAll(".ref-link")];
    const spot: Spot = { holder: holder?.id ?? "", index: links.indexOf(link), top: link.getBoundingClientRect().top };

    saveNow();
    writeVisitData("refSpot", spot);
    const entry = currentEntry();

    // A reference to the place last picked still needs a step of its own to come back from.
    if (entry?.path === path) {
        addStep({ ...entry }, window.location.href);
    }

    navigate();
    writeVisitData("refBack", backLabel);
}

/** The nearest box around an element that scrolls on its own, or null when the whole page does. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight) {
            return box;
        }
    }

    return null;
}

/**
 * Back from a followed reference: puts the link where it was on the screen, once it is showing again. The saved scroll
 * position alone would miss it when the page has changed height, or when the link is inside a panel. Returns a cleanup.
 */
export function returnToSpot(): (() => void) | undefined {
    const spot = readVisitData<Spot | null>("refSpot");

    if (!spot) {
        return;
    }

    let frame = 0;
    let tries = 0;

    function align() {
        const holder = spot!.holder ? document.getElementById(spot!.holder) : document;
        const link = holder?.querySelectorAll<HTMLElement>(".ref-link")[spot!.index];

        // The page or panel may still be loading; a second is plenty.
        if (!link || link.getClientRects().length === 0 || tries < 2) {
            if (++tries < 60) {
                frame = window.requestAnimationFrame(align);
            }
            return;
        }

        const moved = link.getBoundingClientRect().top - spot!.top;
        const box = scrollerOf(link);

        if (box) {
            box.scrollBy({ top: moved });
        } else {
            window.scrollBy({ top: moved });
        }

        link.focus({ preventScroll: true });
        writeVisitData("refSpot", null);
    }

    frame = window.requestAnimationFrame(align);
    return () => window.cancelAnimationFrame(frame);
}

/** A path inside a topic's Quiz or Interview Questions panel. */
const PANEL_PATH = /\.(quizzes|interview)(\/|$)/;

/**
 * Closes a topic's panel. When the step before is the same page without it, this goes Back there, so Back never has a
 * closed panel to open again; else, as after a pick from the menu or a deep link, the current step becomes the page.
 */
export function closePanel(pageId: string, dispatch: (action: ReturnType<typeof panelClosed>) => unknown) {
    const entry = currentEntry();
    const under = entry?.under;

    if (
        !NO_BACK_STEPS &&
        under &&
        !entry.fromMenu &&
        !PANEL_PATH.test(under) &&
        (under === pageId || under.startsWith(`${pageId}.`))
    ) {
        window.history.back();
        return;
    }

    dispatch(panelClosed());

    if (entry) {
        replaceEntry({ ...entry, path: pageId });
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
        addStep({ ...entry }, window.location.href);
    }

    let open = true;
    // A view opened over another, such as full screen over a visit to a type, hands Back to it again when it closes.
    const under = closeOverlay;

    const own = () => {
        open = false;
        if (closeOverlay === own || closeOverlay === null) {
            closeOverlay = under;
        }
        close();
    };

    closeOverlay = own;

    return {
        dismiss: () => {
            if (!open) {
                return;
            }
            if (!NO_BACK_STEPS && entry && closeOverlay === own) {
                window.history.back();
            } else {
                own();
            }
        },
        release: () => {
            open = false;
            if (closeOverlay === own) {
                closeOverlay = under;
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

    atMenu = false;
    const before = currentEntry();
    const entry = newEntry(path, curriculum.activeNodeId);

    if (before?.path === path && !before.menu) {
        // The same place again: it scrolls back to the item, but Back shouldn't need two presses to leave it.
        replaceEntry({ ...entry, fromMenu: before.fromMenu, under: before.under });
    } else {
        pushEntry({ ...entry, fromMenu: before?.menu, under: before?.path });
    }

    return result;
};

interface HistoryStore {
    getState: () => { curriculum: CurriculumState };
    dispatch: (action: ReturnType<typeof locationRestored | typeof menuRevealRequested>) => unknown;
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
    let loaded = false;
    shown = null;
    atMenu = false;

    // Back to a menu step: keep the lesson the reader was in, and open the menu above it at the item they had reached.
    // The step takes over that place, so its address, a reload and going on reading all match what shows.
    function arriveAtMenu(left: Entry, activeNodeId: string) {
        const scroll = readScroll();
        const inLesson = scroll !== null && scroll.stacked && scroll.top >= 0;
        replaceEntry({ ...left, scroll: inLesson ? scroll : left.scroll, activeNodeId, menu: true, fromMenu: false });
        arrivedAt = window.location.href;
        latestActiveNodeId = activeNodeId;
        atMenu = true;
        store.dispatch(menuRevealRequested(activeNodeId));
    }

    returnToLesson = () => {
        stepIntoLesson();
        arrivedAt = window.location.href;

        if (shown) {
            const { path, activeNodeId, scroll } = shown;
            store.dispatch(locationRestored({ path, activeNodeId, scroll }));
        }
    };

    // Show the place the address names. Each entry is stamped once, so it can carry scroll position and page state.
    function arrive() {
        arrivedAt = window.location.href;
        window.clearTimeout(saveTimer);
        saveTimer = 0;

        const entry = currentEntry();
        const path = pathInAddress();
        const active = store.getState().curriculum.activeNodeId;

        if (loaded && entry?.menu && shown?.path && active && isStacked()) {
            arriveAtMenu(shown, active);
            return;
        }

        const leavingMenu = atMenu;
        atMenu = false;

        if (entry && entry.path === path) {
            // Back, Forward, or a reload: put everything back as it was.
            // On a phone the menu would hide the place gone to, so it closes.
            const closeMenu = leavingMenu || (loaded && isPhone());
            const { activeNodeId, scroll } = entry;
            store.dispatch(locationRestored({ path, activeNodeId, scroll, leavingMenu: closeMenu }));
        } else {
            // A new address: a deep link opened cold, or a hash typed or followed while the app runs.
            replaceEntry(newEntry(path, null));

            if (path || locationPath(store.getState().curriculum)) {
                store.dispatch(locationRestored({ path, leavingMenu: loaded && isPhone() }));
            }
        }

        latestActiveNodeId = store.getState().curriculum.activeNodeId;
        // A reload shows the lesson itself, so a menu step becomes a plain place.
        writeCurrent({ activeNodeId: latestActiveNodeId, ...(loaded ? {} : { menu: false }) });
        loaded = true;
    }

    // Scrolling only updates the current entry; it never adds one, but for going on reading from a menu step.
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
        if (target instanceof HTMLElement && target.closest(".app-sidebar, .code-fullscreen, .practice-panel")) {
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
                shown = currentEntry();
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
        returnToLesson = null;
        unsubscribe();
        window.clearTimeout(saveTimer);
        window.removeEventListener("popstate", onPopState);
        window.removeEventListener("hashchange", onHashChange);
        document.removeEventListener("scroll", onScroll, { capture: true });
        window.removeEventListener("pagehide", saveNow);
    };
}
