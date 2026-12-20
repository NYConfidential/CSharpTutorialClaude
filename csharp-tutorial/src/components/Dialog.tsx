import { type ReactNode, useEffect, useId, useRef } from "react";

interface DialogProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** Buttons shown in one row at the bottom, which stays in view while the content scrolls. */
    footer?: ReactNode;
}

/**
 * A modal window on the native <dialog> element, which traps focus, closes on Escape
 * and gives focus back to the button that opened it. A click on the backdrop closes it too.
 */
export function Dialog({ open, title, onClose, children, footer }: DialogProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) {
            return;
        }
        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            className="dialog"
            aria-labelledby={titleId}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="dialog-inner">
                <header className="dialog-header">
                    <h2 id={titleId}>{title}</h2>
                    <button type="button" className="dialog-close" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </header>
                <div className="dialog-body">{children}</div>
                {footer && <footer className="dialog-footer">{footer}</footer>}
            </div>
        </dialog>
    );
}
