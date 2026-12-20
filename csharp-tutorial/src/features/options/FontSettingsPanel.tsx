import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { LevelLabel } from "../curriculum/LevelLabel";
import { findFont, resolveWeight, strongWeight, WEIGHT_NAMES, WEIGHT_STEPS } from "../settings/fonts";
import {
    defaultsSaved,
    effectiveDefaults,
    factoryFontGroups,
    factorySettingsRestored,
    FONT_GROUP_IDS,
    FONT_SCALE_MAX,
    FONT_SCALE_MIN,
    FONT_SCALE_STEP,
    fontChanged,
    type FontGroupId,
    fontSettingsReset,
    fontsFor,
    sameFontGroups,
    scaleChanged,
    weightChanged,
} from "../settings/fontSettingsSlice";
import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from "react";

const GROUP_LABELS: Record<FontGroupId, { tab: string; heading: string; hint: string }> = {
    menu: { tab: "Menu", heading: "Contents menu", hint: "The tree of modules and lessons on the left." },
    code: { tab: "Code", heading: "Code boxes", hint: "Code examples and their output. Only monospace fonts." },
    content: { tab: "Content", heading: "Lesson content", hint: "Lesson text and headings." },
};

export function FontSettingsPanel() {
    const settings = useAppSelector((state) => state.fontSettings);
    const [active, setActive] = useState<FontGroupId>("menu");
    const tabRefs = useRef<Partial<Record<FontGroupId, HTMLButtonElement | null>>>({});
    const id = useId();

    // Arrow keys, Home and End move between the tabs, as in the ARIA tabs pattern.
    function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const index = FONT_GROUP_IDS.indexOf(active);
        const last = FONT_GROUP_IDS.length - 1;
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
        if (next === undefined) {
            return;
        }
        event.preventDefault();
        const group = FONT_GROUP_IDS[(next + FONT_GROUP_IDS.length) % FONT_GROUP_IDS.length];
        setActive(group);
        tabRefs.current[group]?.focus();
    }

    return (
        <section className="font-settings" aria-labelledby={`${id}-heading`}>
            <h3 id={`${id}-heading`}>Fonts</h3>

            <div className="font-tabs" role="tablist" aria-label="Part of the page">
                {FONT_GROUP_IDS.map((group) => (
                    <button
                        key={group}
                        ref={(el) => {
                            tabRefs.current[group] = el;
                        }}
                        type="button"
                        role="tab"
                        id={`${id}-tab-${group}`}
                        aria-controls={`${id}-panel-${group}`}
                        aria-selected={active === group}
                        tabIndex={active === group ? 0 : -1}
                        onClick={() => setActive(group)}
                        onKeyDown={onTabKeyDown}
                    >
                        {GROUP_LABELS[group].tab}
                    </button>
                ))}
            </div>

            {FONT_GROUP_IDS.map((group) => (
                <div
                    key={group}
                    role="tabpanel"
                    id={`${id}-panel-${group}`}
                    aria-labelledby={`${id}-tab-${group}`}
                    hidden={active !== group}
                    className="font-group"
                >
                    {active === group && <FontGroupFields group={group} />}
                </div>
            ))}

            <p className="font-defaults-note">
                {settings.savedDefaults ? "Your own defaults are saved." : "Defaults are the factory settings."} The buttons below
                cover all three parts.
            </p>
        </section>
    );
}

/** "Set as default", "Reset to defaults" and "Restore factory settings", for the bottom row of the Options window. */
export function FontDefaultsButtons() {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.fontSettings);
    const atDefaults = sameFontGroups(settings.current, effectiveDefaults(settings));
    const atFactory = settings.savedDefaults === null && sameFontGroups(settings.current, factoryFontGroups);

    return (
        <>
            <button
                type="button"
                className="reset-button primary"
                disabled={atDefaults}
                onClick={() => dispatch(defaultsSaved())}
            >
                Set as default
            </button>
            <button type="button" className="reset-button" disabled={atDefaults} onClick={() => dispatch(fontSettingsReset())}>
                Reset to defaults
            </button>
            <button
                type="button"
                className="reset-button"
                disabled={atFactory}
                title="Returns to the original fonts and forgets your saved defaults"
                onClick={() => dispatch(factorySettingsRestored())}
            >
                Restore factory settings
            </button>
        </>
    );
}

/** Inline styles that draw a weight the way the page will, outline included when the font lacks it. */
function weightStyle(weight: { weight: number; stroke: string }): CSSProperties {
    return { fontWeight: weight.weight, WebkitTextStrokeWidth: weight.stroke };
}

function FontGroupFields({ group }: { group: FontGroupId }) {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.fontSettings.current[group]);
    const fonts = fontsFor(group);
    const font = findFont(fonts, settings.font);
    const labels = GROUP_LABELS[group];
    const id = useId();

    const previewStyle: CSSProperties = { fontFamily: font.stack, ...weightStyle(resolveWeight(font, settings.weight)) };
    const strong = weightStyle(resolveWeight(font, strongWeight(settings.weight)));
    const anySimulated = WEIGHT_STEPS.some((weight) => resolveWeight(font, weight).simulated);

    return (
        <>
            <h4 className="font-group-heading">{labels.heading}</h4>
            <p className="font-group-hint">{labels.hint}</p>

            <div className="font-fields-row">
                <div className="field">
                    <label htmlFor={`${id}-font`}>Font</label>
                    <select
                        id={`${id}-font`}
                        value={font.id}
                        onChange={(e) => dispatch(fontChanged({ group, value: e.target.value }))}
                    >
                        {fonts.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="field">
                    <label htmlFor={`${id}-size`}>Size</label>
                    <div className="size-control">
                        <button
                            type="button"
                            aria-label={`Smaller ${labels.tab.toLowerCase()} text`}
                            disabled={settings.scale <= FONT_SCALE_MIN}
                            onClick={() => dispatch(scaleChanged({ group, value: settings.scale - FONT_SCALE_STEP }))}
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
                            onChange={(e) => dispatch(scaleChanged({ group, value: Number(e.target.value) }))}
                        />
                        <button
                            type="button"
                            aria-label={`Larger ${labels.tab.toLowerCase()} text`}
                            disabled={settings.scale >= FONT_SCALE_MAX}
                            onClick={() => dispatch(scaleChanged({ group, value: settings.scale + FONT_SCALE_STEP }))}
                        >
                            A+
                        </button>
                        <output htmlFor={`${id}-size`}>{settings.scale}%</output>
                    </div>
                </div>
            </div>

            <fieldset className="field weight-options">
                <legend>Weight</legend>
                {WEIGHT_STEPS.map((weight) => {
                    const resolved = resolveWeight(font, weight);
                    return (
                        <label key={weight}>
                            <input
                                type="radio"
                                name={`${id}-weight`}
                                value={weight}
                                checked={settings.weight === weight}
                                onChange={() => dispatch(weightChanged({ group, value: weight }))}
                            />
                            <span className="weight-name" style={{ fontFamily: font.stack, ...weightStyle(resolved) }}>
                                {WEIGHT_NAMES[weight]}
                            </span>
                            {resolved.simulated && <span className="weight-simulated">(simulated)</span>}
                        </label>
                    );
                })}
                {anySimulated && (
                    <p className="weight-note">
                        {font.label} doesn&rsquo;t have the weights marked simulated, so they are drawn with a thin outline.
                    </p>
                )}
            </fieldset>

            <div className={`font-preview font-preview-${group}`} aria-label="Preview" role="group">
                {group === "menu" && (
                    <div style={{ ...previewStyle, fontSize: `calc(15px * ${settings.scale / 100})` }}>
                        <div style={strong}>
                            <LevelLabel id="13" /> Methods and classes
                        </div>
                        <div className="font-preview-indent">
                            <LevelLabel id="13.1" /> Variables and types
                        </div>
                    </div>
                )}
                {group === "code" && (
                    <pre className="code-island" style={{ ...previewStyle, fontSize: `calc(15px * ${settings.scale / 100})` }}>
                        <code>{'var greeting = "Hello, C#!";\nConsole.WriteLine(greeting);'}</code>
                    </pre>
                )}
                {group === "content" && (
                    <div style={{ ...previewStyle, fontSize: `calc(16px * ${settings.scale / 100})` }}>
                        <div className="font-preview-heading" style={strong}>
                            Variables
                        </div>
                        <p>Variables hold values your program works with.</p>
                    </div>
                )}
            </div>
        </>
    );
}
