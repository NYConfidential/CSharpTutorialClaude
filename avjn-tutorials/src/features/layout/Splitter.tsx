import { Tag } from "../../components/Tag";
import { uiZoom } from "../settings/uiZoom";
import { SIDEBAR_MIN, sidebarMax } from "./useSidebarWidth";
import type { KeyboardEvent, PointerEvent } from "react";

interface Props {
    width: number;
    onResize: (width: number) => void;
    controls: string;
}

const KEY_STEP = 16;

/**
 * A draggable, keyboard-accessible handle between the contents menu and the lesson. Its hit area is wider than the line
 * it draws, and wider still for fingers (see App.css).
 */
export function Splitter({ width, onResize, controls }: Props) {
    function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.preventDefault();
        const handle = e.currentTarget;
        const startX = e.clientX;
        // Start from the width on screen, which a narrow window can hold below the stored one.
        const startWidth = document.getElementById(controls)?.getBoundingClientRect().width ?? width;
        handle.setPointerCapture(e.pointerId);
        document.body.classList.add("resizing");

        function move(ev: globalThis.PointerEvent) {
            onResize((startWidth + ev.clientX - startX) / uiZoom());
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
        const current = Math.min(width, sidebarMax());

        const next: Record<string, number> = {
            ArrowLeft: current - KEY_STEP,
            ArrowRight: current + KEY_STEP,
            Home: SIDEBAR_MIN,
            End: sidebarMax(),
        };

        if (e.key in next) {
            e.preventDefault();
            onResize(next[e.key]);
        }
    }

    return (
        <Tag name="Splitter">
            <div
                className="app-splitter"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize contents menu"
                aria-controls={controls}
                aria-valuemin={SIDEBAR_MIN}
                aria-valuemax={sidebarMax()}
                aria-valuenow={Math.min(width, sidebarMax())}
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onKeyDown={handleKeyDown}
            />
        </Tag>
    );
}
