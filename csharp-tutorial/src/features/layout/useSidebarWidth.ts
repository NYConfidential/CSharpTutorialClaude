import { useCallback, useState } from "react";

export const SIDEBAR_MIN = 220;
export const SIDEBAR_MAX = 600;
const SIDEBAR_DEFAULT = 340;
const STORAGE_KEY = "csharp-tutorial:sidebar-width";

function clamp(width: number): number {
    return Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width)));
}

function readStoredWidth(): number {
    try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        return stored ? clamp(stored) : SIDEBAR_DEFAULT;
    } catch {
        return SIDEBAR_DEFAULT;
    }
}

/** The contents menu's width in pixels, kept between visits. */
export function useSidebarWidth() {
    const [width, setWidthState] = useState(readStoredWidth);

    const setWidth = useCallback((next: number) => {
        const clamped = clamp(next);
        setWidthState(clamped);
        try {
            localStorage.setItem(STORAGE_KEY, String(clamped));
        } catch {
            // Storage can be unavailable (private mode); the width still applies for this visit.
        }
    }, []);

    return [width, setWidth] as const;
}
