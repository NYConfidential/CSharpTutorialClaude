import { Tag } from "../../components/Tag";
import type { RefObject } from "react";

interface Props {
    /** What the button shows full screen, such as "Example 1" or "exercise". */
    label: string;
    /** Gets focus back when the view closes. */
    opener: RefObject<HTMLButtonElement | null>;
    onClick: () => void;
}

/** Four corners pointing out, with no words beside them. */
export function FullScreenButton({ label, opener, onClick }: Props) {
    return (
        <Tag name="FullScreenButton">
            <button
                ref={opener}
                type="button"
                className="code-action-button full-screen-button"
                aria-label={`Show ${label} full screen`}
                title="Full screen"
                onClick={onClick}
            >
                <svg className="code-action-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                    <path
                        d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>
        </Tag>
    );
}
