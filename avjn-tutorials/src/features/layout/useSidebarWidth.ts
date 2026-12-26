import { parseDeepLink } from "../discuss/deepLinks";
import { uiZoom } from "../settings/uiZoom";
import { useCallback, useState } from "react";

export const SIDEBAR_MIN = 220;
export const SIDEBAR_MAX = 600;
const SIDEBAR_DEFAULT = 340;
const STORAGE_KEY = "csharp-tutorial:sidebar-width";
const OPEN_KEY = "csharp-tutorial:sidebar-open";

/** The phone layout, where the contents menu sits above the lesson and the whole page scrolls. Matches App.css. */
export const STACKED_QUERY = "(max-width: 800px)";

/** A phone held upright, where the open menu hides the lesson. Matches App.css. */
export const PHONE_QUERY = "(max-width: 600px)";

/** The widest the menu may be right now: never more than half the window, so the lesson keeps room. */
export function sidebarMax(): number {
    return Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, Math.floor(window.innerWidth / 2 / uiZoom())));
}

function clamp(width: number, max = SIDEBAR_MAX): number {
    return Math.round(Math.min(max, Math.max(SIDEBAR_MIN, width)));
}

function readStoredWidth(): number {
    try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        return stored ? clamp(stored) : SIDEBAR_DEFAULT;
    } catch {
        return SIDEBAR_DEFAULT;
    }
}

function store(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Storage can be unavailable (private mode); the value still applies for this visit.
    }
}

/** The contents menu's width in pixels, kept between visits. */
export function useSidebarWidth() {
    const [width, setWidthState] = useState(readStoredWidth);

    const setWidth = useCallback((next: number) => {
        const clamped = clamp(next, sidebarMax());
        setWidthState(clamped);
        store(STORAGE_KEY, String(clamped));
    }, []);

    return [width, setWidth] as const;
}

function readStoredOpen(): boolean {
    // On phones the menu sits above the lesson, and a pick hides it, so every visit starts with it open. A narrow
    // phone's menu hides the lesson, so there an address that names a place starts with it closed.
    if (window.matchMedia(STACKED_QUERY).matches) {
        return !(window.matchMedia(PHONE_QUERY).matches && parseDeepLink(window.location.hash));
    }

    try {
        return localStorage.getItem(OPEN_KEY) !== "false";
    } catch {
        return true;
    }
}

/** Whether the contents menu is shown, kept between visits on wider screens. */
export function useSidebarOpen() {
    const [open, setOpenState] = useState(readStoredOpen);

    const setOpen = useCallback((next: boolean) => {
        setOpenState(next);
        store(OPEN_KEY, String(next));
    }, []);

    return [open, setOpen] as const;
}
