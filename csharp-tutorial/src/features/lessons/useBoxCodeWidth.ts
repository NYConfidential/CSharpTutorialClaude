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
 * One code box's own code width. It starts at the width chosen in Options > Code, the default for every box, and a
 * change there puts every box back on it. The box's scale sets a width for that box alone until then. The code is laid out for a new position
 * of the scale only once the scale has stood still for REFORMAT_DELAY_MS, and that width's file is loaded right away.
 */
export function useBoxCodeWidth(): BoxCodeWidth {
    const optionsWidth = useOptionsCodeWidth();
    // The scale's position while the reader moves it, and the width the code is laid out for; null follows Options.
    const [moved, setMoved] = useState<number | null>(null);
    const [own, setOwn] = useState<number | null>(null);
    // Options > Code sets the width for every box: a change there puts each box back on it, moved or not.
    const [seenOptionsWidth, setSeenOptionsWidth] = useState(optionsWidth);
    if (seenOptionsWidth !== optionsWidth) {
        setSeenOptionsWidth(optionsWidth);
        setMoved(null);
        setOwn(null);
    }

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
