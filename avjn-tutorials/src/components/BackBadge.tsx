import { Tag } from "./Tag";

// Its own file of styles, so that the first screen doesn't carry them.
void import("./BackBadge.css");

interface Props {
    /** The badge of the place to go back to, such as "Ss1". */
    to: string;
    onClick: () => void;
    className?: string;
}

/** The way back, as a badge with a left arrow that stays at the bottom of the screen. */
export function BackBadge({ to, onClick, className }: Props) {
    return (
        <Tag name="BackBadge">
            <button
                type="button"
                className={className ? `back-badge ${className}` : "back-badge"}
                aria-label={`Back to ${to}`}
                onClick={onClick}
            >
                <span aria-hidden="true">←</span>
                {to}
            </button>
        </Tag>
    );
}
