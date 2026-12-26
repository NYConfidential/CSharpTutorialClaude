import "./discuss.css";
import { Tag } from "../../components/Tag";
import { uiZoom } from "../settings/uiZoom";
import { type BuiltPrompt, type CodeDiscussMode, DISCUSS_MODES, type DiscussMode, type DiscussModeOption } from "./prompts";
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const NOTE_KEY = "csharp-tutorial:discuss-note-seen:v1";
const STATUS_MS = 6000;
/** How close the open menu may come to the window's left edge. */
const MENU_EDGE_PX = 8;

function noteSeen(): boolean {
    try {
        return localStorage.getItem(NOTE_KEY) === "1";
    } catch {
        return false;
    }
}

function markNoteSeen(): void {
    try {
        localStorage.setItem(NOTE_KEY, "1");
    } catch {
        // Storage can be disabled (private mode); the note then shows again next time.
    }
}

interface Props<M extends CodeDiscussMode> {
    /** Builds the prompt and claude.ai link for one mode; called when the menu opens. */
    build: (mode: M) => BuiltPrompt;
    kind: "example" | "exercise" | "question" | "subsection" | "declaration";
    /** What is being discussed, for screen readers, e.g. "Example 2" or "Ss1". */
    subject: string;
    /** The menu's items; the code-example and lesson-quiz set by default. */
    modes?: DiscussModeOption<M>[];
}

/**
 * A "Discuss with Claude" button with a small menu of prompts. Each menu item is a link that opens a new claude.ai chat
 * in a new tab with the prompt already in the message box, and copies the full prompt to the clipboard as a fallback.
 * The app's own tab stays where it was.
 */
export function DiscussWithClaude<M extends CodeDiscussMode = DiscussMode>({
    build,
    kind,
    subject,
    modes = DISCUSS_MODES as DiscussModeOption<M>[],
}: Props<M>) {
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState("");
    const [showNote, setShowNote] = useState(() => !noteSeen());
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const menuId = useId();

    // The menu hangs from the button's right edge; on a narrow phone that can push its left side off the screen.
    useLayoutEffect(() => {
        const menu = menuRef.current;

        if (!open || !menu) {
            return;
        }

        const over = MENU_EDGE_PX - menu.getBoundingClientRect().left;

        if (over > 0) {
            menu.style.right = `${-over / uiZoom()}px`;
        }
    }, [open]);

    useEffect(() => {
        if (!open) {
            return;
        }

        function onPointerDown(e: PointerEvent) {
            if (!rootRef.current?.contains(e.target as Node)) {
                setOpen(false);
            }
        }

        rootRef.current?.querySelector<HTMLElement>(".discuss-item")?.focus();
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    useEffect(() => {
        if (!status) {
            return;
        }

        const timer = window.setTimeout(() => setStatus(""), STATUS_MS);
        return () => window.clearTimeout(timer);
    }, [status]);

    function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
        if (!open) {
            return;
        }

        if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
            buttonRef.current?.focus();
            return;
        }

        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>(".discuss-item") ?? []);
            const at = items.indexOf(document.activeElement as HTMLElement);
            const next = (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
            items[next]?.focus();
        }
    }

    function onPick(prompt: BuiltPrompt) {
        // Copy before the new tab takes focus: browsers only let a focused page write to the clipboard.
        const copied = navigator.clipboard?.writeText(prompt.full);
        const opened = "Opened Claude in a new tab.";

        const thing =
            kind === "question"
                ? "question"
                : kind === "subsection"
                  ? "subsection's name"
                  : kind === "declaration"
                    ? "type's name"
                    : "code";

        if (copied) {
            copied.then(
                () =>
                    setStatus(
                        prompt.shortened
                            ? kind !== "question"
                                ? `${opened} The ${thing} was shortened to fit the link: copied ${prompt.bare ? "all of it" : "full prompt"}, paste it there instead.`
                                : `${opened} The question was too long for the link: copied full prompt, paste it there instead.`
                            : `${opened} ${prompt.bare ? `Copied the ${thing}.` : "Copied full prompt."}`,
                    ),
                () => setStatus(opened),
            );
        } else {
            setStatus(opened);
        }

        markNoteSeen();
        setShowNote(false);
        setOpen(false);
    }

    return (
        <Tag name="DiscussWithClaude">
            <div className="discuss" ref={rootRef} onKeyDown={onKeyDown}>
                <Tag name="Button">
                    <button
                        ref={buttonRef}
                        type="button"
                        className="discuss-button"
                        aria-expanded={open}
                        aria-controls={menuId}
                        aria-label={`Discuss ${subject} with Claude`}
                        title="Discuss with Claude"
                        onClick={() => {
                            // Another button may have shown the note and been used since this one mounted.
                            setShowNote(!noteSeen());
                            setOpen((o) => !o);
                        }}
                    >
                        <svg className="discuss-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                            <path d="M4 5h16v11H10l-5 4v-4H4z" />
                        </svg>
                    </button>
                </Tag>
                {open && (
                    <Tag name="Menu">
                        <div className="discuss-menu" id={menuId} ref={menuRef}>
                            {showNote && (
                                <p className="discuss-note">
                                    {kind === "subsection"
                                        ? "Opens Claude in a new tab naming this subsection, and copies the prompt. Its text is not sent."
                                        : kind === "declaration"
                                          ? "Opens Claude in a new tab naming this type and subsection, and copies the prompt. The code is not sent."
                                          : `Opens Claude in a new tab with this ${kind} filled in, and copies the prompt. Only the lesson content is sent.`}{" "}
                                    This tab stays where it is.
                                </p>
                            )}
                            <ul>
                                {modes.map(({ mode, label, hint }) => {
                                    const prompt = build(mode);
                                    return (
                                        <li key={mode}>
                                            <Tag name="MenuItem">
                                                <a
                                                    className="discuss-item"
                                                    href={prompt.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={() => onPick(prompt)}
                                                >
                                                    <span className="discuss-item-label">{label}</span>
                                                    <span className="discuss-item-hint">{hint}</span>
                                                    <span className="visually-hidden"> (opens in a new tab)</span>
                                                </a>
                                            </Tag>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </Tag>
                )}
                <span className="discuss-status" role="status">
                    {status}
                </span>
            </div>
        </Tag>
    );
}
