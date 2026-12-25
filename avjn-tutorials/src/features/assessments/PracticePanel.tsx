import { Tag } from "../../components/Tag";
import { type ReactNode, useEffect, useId, useRef } from "react";

interface Props {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** The badge of what Back returns to: the section or subsection whose button opened the panel, else the topic. */
    backTo: string;
    /** Opened by the topic's own button: start at the first question. */
    fromTop?: boolean;
}

/**
 * A topic's Quiz or Interview Questions over its page: the whole screen on a phone, a large window on wider screens. It
 * sits inside the lesson, so it follows the lesson's font settings, and keeps its content while closed. A modal
 * <dialog>: it traps focus, and closes on Escape, on the × button and on a click beside it.
 */
export function PracticePanel({ open, title, onClose, children, backTo, fromTop = false }: Props) {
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
        <Tag name="PracticePanel">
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
                    <Tag name="Header">
                        <header className="practice-panel-header">
                            <h3 id={titleId}>{title}</h3>
                            <Tag name="CloseButton">
                                <button type="button" className="practice-panel-close" onClick={onClose} aria-label="Close">
                                    ×
                                </button>
                            </Tag>
                        </header>
                    </Tag>
                    <Tag name="BackButton">
                        <button type="button" className="panel-back" onClick={onClose}>
                            ← Back to {backTo}
                        </button>
                    </Tag>
                    <Tag name="Body">
                        <div className="practice-panel-body">
                            {children}
                            <Tag name="BottomBackButton">
                                <button type="button" className="panel-back panel-back-end" onClick={onClose}>
                                    ← Back to {backTo}
                                </button>
                            </Tag>
                        </div>
                    </Tag>
                </div>
            </dialog>
        </Tag>
    );
}
