import { CODE_WIDTH_MAX, CODE_WIDTH_MIN, CODE_WIDTH_STEP } from "../settings/fontSettingsSlice";
import type { BoxCodeWidth } from "./useBoxCodeWidth";
import { useId } from "react";

interface Props {
    /** The box's label, such as "Example 1", for the controls' names. */
    label: string;
    box: BoxCodeWidth;
}

/** The scale at the top of a code box: the line width, from 50 to 150 characters, its C# is formatted for. */
export function CodeWidthScale({ label, box }: Props) {
    const id = useId();
    const { scale, pending, setScale } = box;

    return (
        <div className={`code-width-scale${pending ? " pending" : ""}`}>
            <label htmlFor={id}>Code width</label>
            <button
                type="button"
                aria-label={`Format ${label} for fewer characters a line`}
                disabled={scale <= CODE_WIDTH_MIN}
                onClick={() => setScale(scale - CODE_WIDTH_STEP)}
            >
                <span aria-hidden="true">{"\u2212"}</span>
            </button>
            <input
                id={id}
                type="range"
                min={CODE_WIDTH_MIN}
                max={CODE_WIDTH_MAX}
                step={CODE_WIDTH_STEP}
                value={scale}
                aria-valuetext={`${scale} characters a line`}
                onChange={(e) => setScale(Number(e.target.value))}
            />
            <button
                type="button"
                aria-label={`Format ${label} for more characters a line`}
                disabled={scale >= CODE_WIDTH_MAX}
                onClick={() => setScale(scale + CODE_WIDTH_STEP)}
            >
                <span aria-hidden="true">+</span>
            </button>
            <output htmlFor={id}>{scale} ch</output>
        </div>
    );
}
