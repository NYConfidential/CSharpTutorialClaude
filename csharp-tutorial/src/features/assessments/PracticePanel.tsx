import { type ReactNode, useEffect, useId, useRef } from "react";

interface Props {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** Set when a section's button opened the panel: a bar that leads back to it. */
    back?: ReactNode;
    /** Opened by the topic's own button: start at the first question. */
    fromTop?: boolean;
}

/**
 * A topic's Quiz or Interview Questions over its page: the whole screen on a phone, a large window on wider screens. It
 * sits inside the lesson, so it follows the lesson's font settings, and keeps its content while closed. A modal
 * <dialog>: it traps focus, and closes on Escape, on the × button and on a click beside it.
 */
export function PracticePanel({ open, title, onClose, children, back, fromTop = false }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;

        if (open && dialog && !dialog.open) {
            dialog.showModal();

            if (fromTop) {
                dialog.querySelector(".practice-panel-body")?.scrollTo({ top: 0 });
            }
        } else if (!open && dialog?.open) {
            dialog.close();
        }
    }, [open, fromTop]);

    return (
        <dialog
            ref={ref}
            className="practice-panel"
            aria-labelledby={titleId}
            onCancel={(event) => {
                // A window inside this one, such as full-screen code, closes on its own.
                if (event.target === event.currentTarget) {
                    event.preventDefault();
                    onClose();
                }
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="practice-panel-inner">
                <header className="practice-panel-header">
                    <h3 id={titleId}>{title}</h3>
                    <button type="button" className="practice-panel-close" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </header>
                {back && (
                    <button type="button" className="panel-back" onClick={onClose}>
                        <span className="panel-back-words">← Back to</span>
                        {back}
                    </button>
                )}
                <div className="practice-panel-body">{children}</div>
            </div>
        </dialog>
    );
}
