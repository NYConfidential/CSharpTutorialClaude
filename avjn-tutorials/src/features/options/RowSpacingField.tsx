import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { ROW_SPACING_MAX, ROW_SPACING_MIN, ROW_SPACING_STEP, rowSpacingChanged } from "../settings/fontSettingsSlice";
import { useId } from "react";

/** The screens where App.css keeps a menu row at least a finger tall. */
const TOUCH_QUERY = "(max-width: 800px), (pointer: coarse)";

/**
 * The space between the rows of the contents menu. Only the Menu tab has it; the sample below shows it. On a touch
 * screen rows are already as small as they may be at the usual spacing, so the slider stops there.
 */
export function RowSpacingField() {
    const dispatch = useAppDispatch();
    const spacing = useAppSelector((state) => state.fontSettings.current.rowSpacing);
    const usual = useAppSelector((state) => state.fontSettings.current.base.rowSpacing);
    const id = useId();
    const touch = window.matchMedia(TOUCH_QUERY).matches;
    // The value that stands for the usual spacing, on the slider, whose 100% is the user's own default.
    const floor = Math.ceil(10000 / usual / ROW_SPACING_STEP) * ROW_SPACING_STEP;
    const min = touch ? Math.min(100, Math.max(ROW_SPACING_MIN, floor)) : ROW_SPACING_MIN;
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
                        disabled={spacing <= min}
                        onClick={() => set(spacing - ROW_SPACING_STEP)}
                    >
                        <span aria-hidden="true">{"\u2212"}</span>
                    </button>
                    <input
                        id={id}
                        type="range"
                        min={min}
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
                {touch && (
                    <p className="field-note">
                        Rows can&rsquo;t go below 44px here, the smallest a finger can tap, so the slider stops at {min}%.
                    </p>
                )}
            </div>
        </Tag>
    );
}
