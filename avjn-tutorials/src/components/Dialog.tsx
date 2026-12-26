import { Tag } from "./Tag";
import { UpdateBar } from "./UpdateBar";
import { type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

interface DialogProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** Buttons shown in one row at the bottom, which stays in view while the content scrolls. */
    footer?: ReactNode;
    /**
     * On wider screens, opens without blocking the page and can be dragged by its title bar, so the page behind it
     * stays in view and usable. On phones it is still a modal sheet from the bottom.
     */
    floating?: boolean;
    /** A further class on the window, for one that needs its own size. */
    className?: string;
}

/** Wider than the phone layout, where the window is a sheet from the bottom. */
const FLOATING_QUERY = "(min-width: 601px)";

interface Offset {
    x: number;
    y: number;
}

/**
 * A window on the native <dialog> element. As a modal it traps focus, closes on Escape and on a click on the backdrop,
 * and gives focus back to the button that opened it. A floating one closes on Escape and the × button.
 */
export function Dialog({ open, title, onClose, children, footer, floating = false, className }: DialogProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
    const [modeless, setModeless] = useState(false);
    const drag = useRef<{ pointer: number; startX: number; startY: number; from: Offset } | null>(null);
    const opener = useRef<Element | null>(null);
    const closeRef = useRef(onClose);

    useEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) {
            return;
        }
        if (open && !dialog.open) {
            const asFloating = floating && window.matchMedia(FLOATING_QUERY).matches;
            opener.current = document.activeElement;
            setModeless(asFloating);
            setOffset({ x: 0, y: 0 });
            if (asFloating) {
                dialog.show();
                dialog.focus();
            } else {
                dialog.showModal();
            }
            // Each opening starts at the top, not where the window was last left.
            dialog.querySelector(".dialog-body")?.scrollTo({ top: 0 });
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open, floating]);

    // A window that isn't modal gets no Escape handling from the browser, and focus goes back by hand.
    useEffect(() => {
        if (!open || !modeless) {
            return;
        }
        const back = opener.current;
        function onKeyDown(event: globalThis.KeyboardEvent) {
            // Escape in a modal window opened over this one belongs to that one.
            if (event.key === "Escape" && !document.querySelector("dialog:modal")) {
                closeRef.current();
            }
        }
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            if (back instanceof HTMLElement) {
                back.focus();
            }
        };
    }, [open, modeless]);

    function onDragStart(event: PointerEvent<HTMLElement>) {
        if (!modeless || event.button !== 0 || (event.target as Element).closest("button")) {
            return;
        }
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, from: offset };
    }

    function onDragMove(event: PointerEvent<HTMLElement>) {
        const state = drag.current;
        const dialog = ref.current;
        if (!state || state.pointer !== event.pointerId || !dialog) {
            return;
        }
        // The title bar never leaves the screen, so the window can always be grabbed again.
        const rect = dialog.getBoundingClientRect();
        const baseLeft = rect.left - offset.x;
        const baseTop = rect.top - offset.y;
        const x = state.from.x + event.clientX - state.startX;
        const y = state.from.y + event.clientY - state.startY;
        setOffset({
            x: Math.min(window.innerWidth - baseLeft - 80, Math.max(80 - baseLeft - rect.width, x)),
            y: Math.min(window.innerHeight - baseTop - 48, Math.max(-baseTop, y)),
        });
    }

    function onDragEnd(event: PointerEvent<HTMLElement>) {
        if (drag.current?.pointer === event.pointerId) {
            drag.current = null;
        }
    }

    return (
        <Tag name="Dialog">
            <dialog
                ref={ref}
                className={["dialog", modeless && "floating", className].filter(Boolean).join(" ")}
                aria-labelledby={titleId}
                tabIndex={-1}
                style={modeless ? { translate: `${offset.x}px ${offset.y}px` } : undefined}
                onClose={onClose}
                onClick={(event) => {
                    if (!modeless && event.target === event.currentTarget) {
                        onClose();
                    }
                }}
            >
                {open && !modeless && <UpdateBar inDialog />}
                <div className="dialog-inner">
                    <Tag name="Header">
                        <header
                            className="dialog-header"
                            onPointerDown={onDragStart}
                            onPointerMove={onDragMove}
                            onPointerUp={onDragEnd}
                            onPointerCancel={onDragEnd}
                        >
                            <h2 id={titleId}>{title}</h2>
                            <Tag name="CloseButton">
                                <button type="button" className="dialog-close" onClick={onClose} aria-label="Close">
                                    ×
                                </button>
                            </Tag>
                        </header>
                    </Tag>
                    <Tag name="Body">
                        <div className="dialog-body">{children}</div>
                    </Tag>
                    {footer && (
                        <Tag name="Footer">
                            <footer className="dialog-footer">{footer}</footer>
                        </Tag>
                    )}
                </div>
            </dialog>
        </Tag>
    );
}
