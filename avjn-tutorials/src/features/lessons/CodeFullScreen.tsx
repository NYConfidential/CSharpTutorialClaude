import { useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { UpdateBar } from "../../components/UpdateBar";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { type BuiltPrompt, CODE_MODES, type CodeDiscussMode, SUBSECTION_MODES } from "../discuss/prompts";
import { type CodeLines } from "../settings/fontSettingsSlice";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

interface Props {
    label: string;
    title?: string;
    discuss?: (mode: CodeDiscussMode) => BuiltPrompt;
    /** What the Discuss button says it is about. */
    kind?: "example" | "exercise" | "declaration";
    /** The Full screen button, which gets focus back on close. */
    opener: RefObject<HTMLButtonElement | null>;
    /** Closes the view by going Back, so its step in the browser's history goes too. */
    onDismiss: () => void;
    children: ReactNode;
}

/** Whether "Wrap on narrow screens" wraps right now; the same width as in App.css. */
const NARROW_QUERY = "(max-width: 800px)";

function wrapsNow(codeLines: CodeLines): boolean {
    return codeLines === "wrap" || (codeLines === "auto" && window.matchMedia(NARROW_QUERY).matches);
}

/**
 * One code example and its output over the whole screen, which suits a phone held sideways. It is a step in the
 * browser's history, so Back closes it, as do the × button and Escape, which go Back too. Wrap lines starts from the
 * Options setting and changes only this view.
 */
export function CodeFullScreen({ label, title, discuss, kind = "example", opener, onDismiss, children }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const codeLines = useAppSelector((state) => state.fontSettings.current.codeLines);
    const [wrap, setWrap] = useState(() => wrapsNow(codeLines));

    useEffect(() => {
        const dialog = ref.current;
        const back = opener.current;
        if (!dialog) {
            return;
        }
        dialog.showModal();

        return () => {
            if (dialog.open) {
                dialog.close();
            }
            back?.focus();
        };
    }, [opener]);

    return (
        <Tag name="CodeFullScreen">
            <dialog
                ref={ref}
                className="code-fullscreen"
                aria-label={`${label}${title ? `: ${title}` : ""}, full screen`}
                onCancel={(event) => {
                    // Escape goes Back like the × button, so the history step goes too.
                    event.preventDefault();
                    onDismiss();
                }}
                onClose={(event) => {
                    // A browser can close the window itself, on a second Escape; Back then takes the step away too.
                    if (!event.currentTarget.open) {
                        onDismiss();
                    }
                }}
            >
                <UpdateBar inDialog />
                <div className="code-fullscreen-header">
                    <span className="code-label">{label}</span>
                    {title && <span className="code-title">{title}</span>}
                    <span className="code-actions">
                        <Tag name="WrapToggle">
                            <label className="code-wrap-toggle">
                                <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} />
                                Wrap lines
                            </label>
                        </Tag>
                        {discuss && (
                            <DiscussWithClaude
                                build={discuss}
                                kind={kind}
                                subject={label}
                                modes={kind === "declaration" ? SUBSECTION_MODES : CODE_MODES}
                            />
                        )}
                        <Tag name="CloseButton">
                            <button
                                type="button"
                                className="code-action-button code-fullscreen-close"
                                aria-label="Close full screen"
                                onClick={onDismiss}
                            >
                                <span aria-hidden="true">×</span>
                            </button>
                        </Tag>
                    </span>
                </div>
                <div className={`code-fullscreen-body ${wrap ? "code-wrap" : "code-nowrap"}`}>{children}</div>
            </dialog>
        </Tag>
    );
}
