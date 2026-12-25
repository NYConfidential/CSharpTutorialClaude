import { Tag } from "../../components/Tag";
import { copyText } from "./copyText";
import { useEffect, useRef, useState } from "react";

const STATUS_MS = 4000;

interface Props {
    label: string;
    /** The text, or how to fetch it at the press. */
    text: string | (() => Promise<string>);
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
            const value = typeof text === "string" ? text : await text();
            setResult({ copied: await copyText(value, buttonRef.current) });
        }
    }

    const message = result && (result.copied ? "Copied" : "Couldn\u2019t copy");

    return (
        <>
            <Tag name="CopyButton">
                <button ref={buttonRef} type="button" className="copy-button" onClick={() => void onCopy()}>
                    {message ?? label}
                </button>
            </Tag>
            <span role="status" className="visually-hidden">
                {message}
            </span>
        </>
    );
}
