import { useEffect, useRef, useState } from "react";

const STATUS_MS = 4000;

/**
 * Copies without the clipboard API, which browsers offer only on https and localhost, not on a phone that opens the
 * dev server by its network address. The text field goes next to the button, because an open window keeps focus inside.
 */
function copyWithTextField(text: string, button: HTMLButtonElement): boolean {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.className = "visually-hidden";
    // The class collapses white space, which would lose the line breaks and indentation in the copy.
    field.style.whiteSpace = "pre";
    button.after(field);
    field.select();
    try {
        return document.execCommand("copy");
    } catch {
        return false;
    } finally {
        field.remove();
        button.focus({ preventScroll: true });
    }
}

async function copyText(text: string, button: HTMLButtonElement): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return copyWithTextField(text, button);
    }
}

interface Props {
    label: string;
    text: string;
}

/** A button that copies a text and shows for a moment, in place of its label, whether that worked. */
export function CopyButton({ label, text }: Props) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    // A new object for every press, so pressing again restarts the timer.
    const [result, setResult] = useState<{ copied: boolean } | null>(null);

    useEffect(() => {
        if (!result) {
            return;
        }

        const timer = window.setTimeout(() => setResult(null), STATUS_MS);
        return () => window.clearTimeout(timer);
    }, [result]);

    async function onCopy() {
        if (buttonRef.current) {
            setResult({ copied: await copyText(text, buttonRef.current) });
        }
    }

    const message = result && (result.copied ? "Copied" : "Couldn\u2019t copy");

    return (
        <>
            <button ref={buttonRef} type="button" className="copy-button" onClick={() => void onCopy()}>
                {message ?? label}
            </button>
            <span role="status" className="visually-hidden">
                {message}
            </span>
        </>
    );
}
