import { CODE_WIDTH_MAX, CODE_WIDTH_MIN } from "../settings/fontSettingsSlice";
import { preloadCodeWidth, useOptionsCodeWidth } from "./codeWidths";
import { useEffect, useState } from "react";

/** How long a box waits after its scale last moved before it lays the code out again, so the change is seen. */
export const REFORMAT_DELAY_MS = 1000;

export interface BoxCodeWidth {
    /** Where the box's scale stands. */
    scale: number;
    /** The width the box's code is formatted for now; it catches up with the scale after REFORMAT_DELAY_MS. */
    width: number;
    /** The scale has moved and the code has not been laid out for it yet. */
    pending: boolean;
    setScale: (width: number) => void;
}

/**
 * One code box's own code width. It starts at the width chosen in Options > Code and follows it until the reader moves
 * the box's scale; a box set back to the Options width follows Options again. The code is laid out for a new position
 * of the scale only once the scale has stood still for REFORMAT_DELAY_MS, and that width's file is loaded right away.
 */
export function useBoxCodeWidth(): BoxCodeWidth {
    const optionsWidth = useOptionsCodeWidth();
    // The scale's position while the reader moves it, and the width the code is laid out for; null follows Options.
    const [moved, setMoved] = useState<number | null>(null);
    const [own, setOwn] = useState<number | null>(null);

    useEffect(() => {
        if (moved === null) {
            return;
        }
        preloadCodeWidth(moved);

        const timer = setTimeout(() => {
            const follows = moved === optionsWidth;
            setOwn(follows ? null : moved);
            setMoved(follows ? null : moved);
        }, REFORMAT_DELAY_MS);

        return () => clearTimeout(timer);
    }, [moved, optionsWidth]);

    const width = own ?? optionsWidth;
    const scale = moved ?? width;
    const setScale = (value: number) => setMoved(Math.min(CODE_WIDTH_MAX, Math.max(CODE_WIDTH_MIN, value)));

    return { scale, width, pending: scale !== width, setScale };
}
