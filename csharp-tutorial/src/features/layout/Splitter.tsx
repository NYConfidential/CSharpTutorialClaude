import { SIDEBAR_MAX, SIDEBAR_MIN } from "./useSidebarWidth";
import type { KeyboardEvent, PointerEvent } from "react";

interface Props {
    width: number;
    onResize: (width: number) => void;
    controls: string;
}

const KEY_STEP = 16;

/** A draggable, keyboard-accessible handle between the contents menu and the lesson. */
export function Splitter({ width, onResize, controls }: Props) {
    function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.preventDefault();
        const handle = e.currentTarget;
        const startX = e.clientX;
        const startWidth = width;
        handle.setPointerCapture(e.pointerId);
        document.body.classList.add("resizing");

        function move(ev: globalThis.PointerEvent) {
            onResize(startWidth + ev.clientX - startX);
        }

        function end() {
            handle.removeEventListener("pointermove", move);
            handle.removeEventListener("pointerup", end);
            handle.removeEventListener("pointercancel", end);
            document.body.classList.remove("resizing");
        }
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", end);
        handle.addEventListener("pointercancel", end);
    }

    function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        const next: Record<string, number> = {
            ArrowLeft: width - KEY_STEP,
            ArrowRight: width + KEY_STEP,
            Home: SIDEBAR_MIN,
            End: SIDEBAR_MAX,
        };

        if (e.key in next) {
            e.preventDefault();
            onResize(next[e.key]);
        }
    }

    return (
        <div
            className="app-splitter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize contents menu"
            aria-controls={controls}
            aria-valuemin={SIDEBAR_MIN}
            aria-valuemax={SIDEBAR_MAX}
            aria-valuenow={width}
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onKeyDown={handleKeyDown}
        />
    );
}
