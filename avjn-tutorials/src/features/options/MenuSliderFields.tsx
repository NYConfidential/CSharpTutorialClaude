import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import {
    badgeSizeChanged,
    ROW_SPACING_MAX,
    ROW_SPACING_MIN,
    ROW_SPACING_STEP,
    rowSpacingChanged,
} from "../settings/fontSettingsSlice";
import { useId } from "react";

interface PercentFieldProps {
    label: string;
    lessLabel: string;
    moreLabel: string;
    value: number;
    onChange: (value: number) => void;
}

/** A slider with minus and plus buttons, on the same scale as every other slider in Options. */
function PercentField({ label, lessLabel, moreLabel, value, onChange }: PercentFieldProps) {
    const id = useId();

    return (
        <div className="field">
            <div className="field-label-row">
                <label htmlFor={id}>{label}</label>
                {value !== 100 && <span className="field-source custom">Custom</span>}
            </div>
            <div className="size-control">
                <button
                    type="button"
                    aria-label={lessLabel}
                    disabled={value <= ROW_SPACING_MIN}
                    onClick={() => onChange(value - ROW_SPACING_STEP)}
                >
                    <span aria-hidden="true">{"\u2212"}</span>
                </button>
                <input
                    id={id}
                    type="range"
                    min={ROW_SPACING_MIN}
                    max={ROW_SPACING_MAX}
                    step={ROW_SPACING_STEP}
                    value={value}
                    aria-valuetext={`${value}%`}
                    onChange={(e) => onChange(Number(e.target.value))}
                />
                <button
                    type="button"
                    aria-label={moreLabel}
                    disabled={value >= ROW_SPACING_MAX}
                    onClick={() => onChange(value + ROW_SPACING_STEP)}
                >
                    <span aria-hidden="true">+</span>
                </button>
                <output htmlFor={id}>{value}%</output>
            </div>
        </div>
    );
}

/** The size of the contents menu's badges. Only the Menu tab has it; the sample above shows it. */
export function BadgeSizeField() {
    const dispatch = useAppDispatch();
    const size = useAppSelector((state) => state.fontSettings.current.badgeSize);

    return (
        <Tag name="BadgeSizeField">
            <PercentField
                label="Badge font size"
                lessLabel="Smaller menu badges"
                moreLabel="Larger menu badges"
                value={size}
                onChange={(value) => dispatch(badgeSizeChanged(value))}
            />
        </Tag>
    );
}

/** The space between the rows of the contents menu. Only the Menu tab has it; the sample above shows it. */
export function RowSpacingField() {
    const dispatch = useAppDispatch();
    const spacing = useAppSelector((state) => state.fontSettings.current.rowSpacing);

    return (
        <Tag name="RowSpacingField">
            <PercentField
                label="Row spacing"
                lessLabel="Less space between menu rows"
                moreLabel="More space between menu rows"
                value={spacing}
                onChange={(value) => dispatch(rowSpacingChanged(value))}
            />
        </Tag>
    );
}
