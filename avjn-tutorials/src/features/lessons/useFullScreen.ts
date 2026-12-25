import { openOverlay } from "../navigation/history";
import { useEffect, useRef, useState } from "react";

/** A full-screen view and the button that opens it. */
export function useFullScreen() {
    const [open, setOpen] = useState(false);
    const opener = useRef<HTMLButtonElement>(null);
    const overlayRef = useRef<ReturnType<typeof openOverlay> | null>(null);

    // A box that leaves the page with its view open, as on a jump from the browser's history list, lets the step go.
    useEffect(() => () => overlayRef.current?.release(), []);

    function show() {
        // The view is a step in the browser's history, so Back closes it.
        overlayRef.current = openOverlay(() => {
            overlayRef.current = null;
            setOpen(false);
        });
        setOpen(true);
    }

    function dismiss() {
        overlayRef.current?.dismiss();
    }

    return { open, opener, show, dismiss };
}
