import { Tag } from "../../components/Tag";
import { LevelLabel } from "../curriculum/LevelLabel";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";

interface Row {
    id: string;
    level: string;
    title: string;
    children?: Row[];
}

/** One branch down to the subsections, with a second row where a guide line has to run past one. */
const SAMPLE: Row = {
    id: "13",
    level: "module",
    title: "Methods and classes",
    children: [
        {
            id: "13.1",
            level: "lesson",
            title: "Variables and types",
            children: [
                {
                    id: "13.1.1",
                    level: "topic",
                    title: "Value types",
                    children: [
                        {
                            id: "13.1.1.1",
                            level: "section",
                            title: "Declaring",
                            children: [
                                { id: "13.1.1.1.1", level: "subsection", title: "Numbers" },
                                { id: "13.1.1.1.2", level: "subsection", title: "Text" },
                            ],
                        },
                    ],
                },
            ],
        },
        { id: "13.2", level: "lesson", title: "Methods", children: [] },
    ],
};

function SampleRow({ row }: { row: Row }) {
    const open = Boolean(row.children?.length);

    return (
        // The guide lines and the arrows come from the menu's own styles, which read these attributes.
        <li role="treeitem" className={`tree-item tree-${row.level}`} aria-expanded={row.children ? open : undefined}>
            <div className="tree-row">
                <span className={`tree-toggle${row.children ? (open ? " open" : "") : " leaf"}`} />
                <LevelLabel id={row.id} />
                <span className="tree-title">{row.title}</span>
            </div>
            {open && (
                <ul role="group">
                    {row.children!.map((child) => (
                        <SampleRow key={child.id} row={child} />
                    ))}
                </ul>
            )}
        </li>
    );
}

const HEIGHT_KEY = "csharp-tutorial:menu-preview-height";
const HEIGHT_MIN = 60;
const KEY_STEP = 24;

function readStoredHeight(): number | null {
    try {
        return Number(localStorage.getItem(HEIGHT_KEY)) || null;
    } catch {
        return null;
    }
}

/**
 * The height the reader has dragged the sample to, kept between visits. It is a limit, so a sample that is shorter,
 * after a smaller font, leaves no empty space.
 */
function usePreviewHeight() {
    const [height, setHeight] = useState(readStoredHeight);

    function resize(next: number) {
        const clamped = Math.round(Math.max(HEIGHT_MIN, next));
        setHeight(clamped);

        try {
            localStorage.setItem(HEIGHT_KEY, String(clamped));
        } catch {
            // Storage can be unavailable (private mode); the height still applies for this visit.
        }
    }

    return [height, resize] as const;
}

/** The bar under the sample that is dragged, or moved with the arrow keys, to make it taller or shorter. */
function HeightHandle({ controls, onResize }: { controls: string; onResize: (height: number) => void }) {
    // The sample's height now, and how many screen pixels one of its own is: the window may be zoomed.
    function measure() {
        const sample = document.getElementById(controls)!;
        const zoom = sample.getBoundingClientRect().height / sample.offsetHeight || 1;
        return { height: sample.offsetHeight, all: sample.scrollHeight, zoom };
    }

    function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.preventDefault();
        const handle = e.currentTarget;
        const startY = e.clientY;
        const { height, all, zoom } = measure();
        handle.setPointerCapture(e.pointerId);

        function move(ev: globalThis.PointerEvent) {
            onResize(Math.min(all + 2, height + (ev.clientY - startY) / zoom));
        }

        function end() {
            handle.removeEventListener("pointermove", move);
            handle.removeEventListener("pointerup", end);
            handle.removeEventListener("pointercancel", end);
        }
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", end);
        handle.addEventListener("pointercancel", end);
    }

    function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        const { height, all } = measure();

        const next: Record<string, number> = {
            ArrowUp: height - KEY_STEP,
            ArrowDown: Math.min(all + 2, height + KEY_STEP),
            Home: HEIGHT_MIN,
            End: all + 2,
        };

        if (e.key in next) {
            e.preventDefault();
            onResize(next[e.key]);
        }
    }

    return (
        <div
            className="menu-preview-handle"
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize menu preview"
            aria-controls={controls}
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onKeyDown={handleKeyDown}
        />
    );
}

/**
 * A small copy of the contents menu, with its font, weight, badges, lines and row spacing. It is only to look at. It
 * stays under the Options tabs while the settings below it scroll, so each change shows as it is made. The bar under it
 * sets how tall it is.
 */
export function MenuPreview() {
    const box = useRef<HTMLDivElement>(null);
    const id = useId();
    const [height, resize] = usePreviewHeight();
    const limit = height === null ? undefined : ({ "--preview-height": `${height}px` } as CSSProperties);

    // The tabs take one row or two, so where the sample sticks is measured.
    useEffect(() => {
        const sample = box.current!;
        const tabs = sample.closest(".font-settings")?.querySelector<HTMLElement>(".font-tabs");
        if (!tabs || typeof ResizeObserver === "undefined") {
            return;
        }

        const observer = new ResizeObserver(() => {
            sample.style.top = `${tabs.offsetHeight}px`;
        });

        observer.observe(tabs);
        return () => observer.disconnect();
    }, []);

    return (
        <Tag name="MenuPreview">
            <div ref={box} className="menu-preview-frame">
                <div
                    id={id}
                    className="font-preview menu-preview"
                    style={limit}
                    role="group"
                    aria-label="Menu preview"
                    tabIndex={0}
                >
                    <div className="curriculum-tree" inert>
                        <ul>
                            <SampleRow row={SAMPLE} />
                        </ul>
                    </div>
                </div>
                <HeightHandle controls={id} onResize={resize} />
            </div>
        </Tag>
    );
}
