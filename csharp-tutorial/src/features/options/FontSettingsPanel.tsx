import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { CODE_FONTS, findFont, TEXT_FONTS, WEIGHT_NAMES } from "../settings/fonts";
import {
    codeFontChanged,
    FONT_SCALE_MAX,
    FONT_SCALE_MIN,
    FONT_SCALE_STEP,
    fontSettingsReset,
    initialFontSettings,
    scaleChanged,
    textFontChanged,
    weightChanged,
} from "../settings/fontSettingsSlice";
import { useId } from "react";

export function FontSettingsPanel() {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.fontSettings);
    const textFont = findFont(TEXT_FONTS, settings.textFont);
    const codeFont = findFont(CODE_FONTS, settings.codeFont);
    const id = useId();

    const isDefault = (Object.keys(initialFontSettings) as (keyof typeof initialFontSettings)[]).every(
        (key) => settings[key] === initialFontSettings[key],
    );

    return (
        <section className="font-settings" aria-labelledby={`${id}-heading`}>
            <h3 id={`${id}-heading`}>Fonts</h3>

            <div className="field">
                <label htmlFor={`${id}-text`}>Text font</label>
                <select id={`${id}-text`} value={textFont.id} onChange={(e) => dispatch(textFontChanged(e.target.value))}>
                    {TEXT_FONTS.map((font) => (
                        <option key={font.id} value={font.id}>
                            {font.label}
                        </option>
                    ))}
                </select>
            </div>

            <div className="field">
                <label htmlFor={`${id}-code`}>Code font</label>
                <select id={`${id}-code`} value={codeFont.id} onChange={(e) => dispatch(codeFontChanged(e.target.value))}>
                    {CODE_FONTS.map((font) => (
                        <option key={font.id} value={font.id}>
                            {font.label}
                        </option>
                    ))}
                </select>
            </div>

            <div className="field">
                <label htmlFor={`${id}-size`}>Text size</label>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label="Smaller text"
                        disabled={settings.scale <= FONT_SCALE_MIN}
                        onClick={() => dispatch(scaleChanged(settings.scale - FONT_SCALE_STEP))}
                    >
                        A−
                    </button>
                    <input
                        id={`${id}-size`}
                        type="range"
                        min={FONT_SCALE_MIN}
                        max={FONT_SCALE_MAX}
                        step={FONT_SCALE_STEP}
                        value={settings.scale}
                        aria-valuetext={`${settings.scale}%`}
                        onChange={(e) => dispatch(scaleChanged(Number(e.target.value)))}
                    />
                    <button
                        type="button"
                        aria-label="Larger text"
                        disabled={settings.scale >= FONT_SCALE_MAX}
                        onClick={() => dispatch(scaleChanged(settings.scale + FONT_SCALE_STEP))}
                    >
                        A+
                    </button>
                    <output htmlFor={`${id}-size`}>{settings.scale}%</output>
                </div>
            </div>

            <fieldset className="field weight-options">
                <legend>Weight</legend>
                {textFont.weights.map((weight) => (
                    <label key={weight} style={{ fontWeight: weight }}>
                        <input
                            type="radio"
                            name={`${id}-weight`}
                            value={weight}
                            checked={settings.weight === weight}
                            onChange={() => dispatch(weightChanged(weight))}
                        />
                        {WEIGHT_NAMES[weight] ?? weight}
                    </label>
                ))}
            </fieldset>

            <div className="font-preview" aria-label="Preview">
                <p>Variables hold values your program works with.</p>
                <pre>
                    <code>{'var greeting = "Hello, C#!";'}</code>
                </pre>
            </div>

            <button type="button" className="reset-button" disabled={isDefault} onClick={() => dispatch(fontSettingsReset())}>
                Reset to defaults
            </button>
        </section>
    );
}
