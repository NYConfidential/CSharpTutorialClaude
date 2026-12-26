import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { ROW_SPACING_MAX, ROW_SPACING_MIN, ROW_SPACING_STEP, rowSpacingChanged } from "../settings/fontSettingsSlice";
import { useId } from "react";

/** The space between the rows of the contents menu. Only the Menu tab has it; the sample above shows it. */
export function RowSpacingField() {
    const dispatch = useAppDispatch();
    const spacing = useAppSelector((state) => state.fontSettings.current.rowSpacing);
    const id = useId();
    const set = (value: number) => dispatch(rowSpacingChanged(value));

    return (
        <Tag name="RowSpacingField">
            <div className="field">
                <div className="field-label-row">
                    <label htmlFor={id}>Row spacing</label>
                    {spacing !== 100 && <span className="field-source custom">Custom</span>}
                </div>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label="Less space between menu rows"
                        disabled={spacing <= ROW_SPACING_MIN}
                        onClick={() => set(spacing - ROW_SPACING_STEP)}
                    >
                        <span aria-hidden="true">{"\u2212"}</span>
                    </button>
                    <input
                        id={id}
                        type="range"
                        min={ROW_SPACING_MIN}
                        max={ROW_SPACING_MAX}
                        step={ROW_SPACING_STEP}
                        value={spacing}
                        aria-valuetext={`${spacing}%`}
                        onChange={(e) => set(Number(e.target.value))}
                    />
                    <button
                        type="button"
                        aria-label="More space between menu rows"
                        disabled={spacing >= ROW_SPACING_MAX}
                        onClick={() => set(spacing + ROW_SPACING_STEP)}
                    >
                        <span aria-hidden="true">+</span>
                    </button>
                    <output htmlFor={id}>{spacing}%</output>
                </div>
                <p className="field-note">On a touch screen a row is never less than a finger&rsquo;s height.</p>
            </div>
        </Tag>
    );
}
