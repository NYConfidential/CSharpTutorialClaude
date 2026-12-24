import { Tag } from "../../components/Tag";
import { copyText } from "./copyText";
import { useEffect, useRef, useState } from "react";

const STATUS_MS = 4000;

interface Props {
    label: string;
    title: string;
    url: string;
}

/** A button that opens the device's share sheet for a link, and copies the link where the browser has none. */
export function ShareButton({ label, title, url }: Props) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    // A new object for every press, so pressing again restarts the timer.
    const [result, setResult] = useState<{ message: string } | null>(null);

    useEffect(() => {
        if (!result) {
            return;
        }

        const timer = window.setTimeout(() => setResult(null), STATUS_MS);
        return () => window.clearTimeout(timer);
    }, [result]);

    async function onShare() {
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({ title, url });
                return;
            } catch (error) {
                // The reader closed the share sheet: nothing to do. Any other failure falls back to copying.
                if (error instanceof DOMException && error.name === "AbortError") {
                    return;
                }
            }
        }

        if (buttonRef.current) {
            const copied = await copyText(url, buttonRef.current);
            setResult({ message: copied ? "Link copied" : `Couldn\u2019t copy. The link is ${url}` });
        }
    }

    return (
        <>
            <Tag name="ShareButton">
                <button ref={buttonRef} type="button" className="reset-button share-button" onClick={() => void onShare()}>
                    {result?.message ?? label}
                </button>
            </Tag>
            <span role="status" className="visually-hidden">
                {result?.message}
            </span>
        </>
    );
}
