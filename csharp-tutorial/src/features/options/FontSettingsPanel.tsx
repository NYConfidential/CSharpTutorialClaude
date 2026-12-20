import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { LevelLabel } from "../curriculum/LevelLabel";
import { findFont, resolveWeight, strongWeight, WEIGHT_NAMES, WEIGHT_STEPS } from "../settings/fonts";
import {
    atScopeDefaults,
    atScopeFactory,
    CODE_FALLBACK_FONT,
    codeFontFromApp,
    defaultsSaved,
    everythingFactoryRestored,
    everythingReset,
    fieldCustomised,
    fieldInherited,
    FONT_FIELDS,
    FONT_GROUP_IDS,
    FONT_SCALE_MAX,
    FONT_SCALE_MIN,
    FONT_SCALE_STEP,
    FONT_SCOPE_IDS,
    fontChanged,
    type FontField,
    type FontGroupId,
    type FontGroupSettings,
    type FontOverrides,
    type FontScopeId,
    fontsFor,
    groupInherited,
    hasOverrides,
    resolveGroup,
    scaleChanged,
    scopeFactoryRestored,
    scopeReset,
    weightChanged,
} from "../settings/fontSettingsSlice";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

const SCOPE_LABELS: Record<FontScopeId, { tab: string; heading: string; hint: string }> = {
    app: {
        tab: "Application",
        heading: "Application",
        hint: "The base font, size and weight for the whole app. Menu, Code and Content follow these unless you give them their own. The header and this Options window use them too.",
    },
    menu: { tab: "Menu", heading: "Contents menu", hint: "The tree of modules and lessons on the left." },
    code: { tab: "Code", heading: "Code boxes", hint: "Code examples and their output. Only monospace fonts." },
    content: { tab: "Content", heading: "Lesson content", hint: "Lesson text and headings." },
};

const FIELD_NAMES: Record<FontField, string> = { font: "font", scale: "size", weight: "weight" };

/** "font and size", "font, size and weight". */
function listFields(fields: readonly FontField[]): string {
    const names = fields.map((field) => FIELD_NAMES[field]);
    return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function ownFields(own: FontOverrides): FontField[] {
    return FONT_FIELDS.filter((field) => own[field] !== undefined);
}

interface FontSettingsPanelProps {
    active: FontScopeId;
    onActiveChange: (scope: FontScopeId) => void;
}

export function FontSettingsPanel({ active, onActiveChange }: FontSettingsPanelProps) {
    const tabRefs = useRef<Partial<Record<FontScopeId, HTMLButtonElement | null>>>({});
    const id = useId();

    // Arrow keys, Home and End move between the tabs, as in the ARIA tabs pattern.
    function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const index = FONT_SCOPE_IDS.indexOf(active);
        const last = FONT_SCOPE_IDS.length - 1;
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
        if (next === undefined) {
            return;
        }
        event.preventDefault();
        const scope = FONT_SCOPE_IDS[(next + FONT_SCOPE_IDS.length) % FONT_SCOPE_IDS.length];
        onActiveChange(scope);
        tabRefs.current[scope]?.focus();
    }

    return (
        <section className="font-settings" aria-labelledby={`${id}-heading`}>
            <h3 id={`${id}-heading`}>Fonts</h3>

            <div className="font-tabs" role="tablist" aria-label="Part of the app">
                {FONT_SCOPE_IDS.map((scope) => (
                    <button
                        key={scope}
                        ref={(el) => {
                            tabRefs.current[scope] = el;
                        }}
                        type="button"
                        role="tab"
                        id={`${id}-tab-${scope}`}
                        aria-controls={`${id}-panel-${scope}`}
                        aria-selected={active === scope}
                        tabIndex={active === scope ? 0 : -1}
                        className={scope === "app" ? "font-tab-app" : undefined}
                        onClick={() => onActiveChange(scope)}
                        onKeyDown={onTabKeyDown}
                    >
                        {SCOPE_LABELS[scope].tab}
                    </button>
                ))}
            </div>

            {FONT_SCOPE_IDS.map((scope) => (
                <div
                    key={scope}
                    role="tabpanel"
                    id={`${id}-panel-${scope}`}
                    aria-labelledby={`${id}-tab-${scope}`}
                    hidden={active !== scope}
                    className="font-group"
                >
                    {active === scope && (scope === "app" ? <AppFields /> : <GroupFields group={scope} />)}
                </div>
            ))}

            <ScopeNote scope={active} />
        </section>
    );
}

/** Says what the bottom buttons will act on, and whether the tab has saved defaults. */
function ScopeNote({ scope }: { scope: FontScopeId }) {
    const saved = useAppSelector((state) => state.fontSettings.savedDefaults[scope]) !== null;
    const tab = SCOPE_LABELS[scope].tab;

    return (
        <p className="font-defaults-note">
            {saved ? `Your own ${tab} defaults are saved.` : `${tab} defaults are the factory settings.`}{" "}
            {scope === "app"
                ? "Set as default saves the Application settings. The other two buttons act on all four tabs."
                : `The buttons below act on the ${tab} tab only.`}
        </p>
    );
}

function AppFields() {
    const dispatch = useAppDispatch();
    const layers = useAppSelector((state) => state.fontSettings.current);

    return (
        <>
            <ScopeHeading scope="app" />
            <FontFields
                scope="app"
                values={layers.app}
                onFont={(value) => dispatch(fontChanged({ scope: "app", value }))}
                onScale={(value) => dispatch(scaleChanged({ scope: "app", value }))}
                onWeight={(value) => dispatch(weightChanged({ scope: "app", value }))}
            />
            <div className="app-followers" role="group" aria-label="Which parts follow these settings">
                <h5>How the other tabs use these settings</h5>
                <ul>
                    {FONT_GROUP_IDS.map((group) => {
                        const own = ownFields(layers[group]);
                        return (
                            <li key={group}>
                                <span className="app-follower-name">{SCOPE_LABELS[group].tab}</span>{" "}
                                {own.length === 0 ? (
                                    <span className="field-source">follows all settings</span>
                                ) : own.length === FONT_FIELDS.length ? (
                                    <span className="field-source custom">own font, size and weight</span>
                                ) : (
                                    <span className="field-source custom">
                                        follows {listFields(FONT_FIELDS.filter((field) => !own.includes(field)))}, own{" "}
                                        {listFields(own)}
                                    </span>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </>
    );
}

function GroupFields({ group }: { group: FontGroupId }) {
    const dispatch = useAppDispatch();
    const layers = useAppSelector((state) => state.fontSettings.current);
    const own = layers[group];
    const values = resolveGroup(layers, group);
    const custom = ownFields(own);
    const appFont = findFont(fontsFor("app"), layers.app.font);

    let fontNote: string | undefined;
    if (group === "code" && own.font === undefined) {
        fontNote =
            codeFontFromApp(layers.app.font) === CODE_FALLBACK_FONT
                ? `Application uses ${appFont.label}, which isn't monospace, so code uses ${findFont(fontsFor("code"), CODE_FALLBACK_FONT).label}. Size and weight follow Application as usual.`
                : `Application uses ${appFont.label}, which is monospace, so code uses it too.`;
    }

    return (
        <>
            <ScopeHeading scope={group} />
            <div className="inherit-bar">
                <span>
                    {custom.length === 0
                        ? "Follows the Application settings."
                        : custom.length === FONT_FIELDS.length
                          ? "Uses its own font, size and weight."
                          : `Own ${listFields(custom)}; the rest follows Application.`}
                </span>
                <button
                    type="button"
                    className="reset-button"
                    disabled={!hasOverrides(own)}
                    onClick={() => dispatch(groupInherited(group))}
                >
                    Follow Application for all
                </button>
            </div>
            <FontFields
                scope={group}
                values={values}
                own={own}
                fontNote={fontNote}
                onFont={(value) => dispatch(fontChanged({ scope: group, value }))}
                onScale={(value) => dispatch(scaleChanged({ scope: group, value }))}
                onWeight={(value) => dispatch(weightChanged({ scope: group, value }))}
                onInheritChange={(field, inherit) =>
                    dispatch(inherit ? fieldInherited({ group, field }) : fieldCustomised({ group, field }))
                }
            />
        </>
    );
}

function ScopeHeading({ scope }: { scope: FontScopeId }) {
    const labels = SCOPE_LABELS[scope];
    return (
        <>
            <h4 className="font-group-heading">{labels.heading}</h4>
            <p className="font-group-hint">{labels.hint}</p>
        </>
    );
}

const CONFIRM_TEXT = {
    reset: {
        question: "Reset all four tabs to your saved defaults? Tabs without saved defaults go back to the factory settings.",
        action: "Reset everything",
    },
    factory: {
        question: "Restore the factory settings on all four tabs and forget every saved default?",
        action: "Restore everything",
    },
} as const;

/**
 * "Set as default", "Reset to defaults" and "Restore factory settings", for the bottom row of the Options window.
 * On Menu, Code and Content they act on that tab only. On Application the last two act on every tab, so they ask
 * first.
 */
export function FontDefaultsButtons({ scope }: { scope: FontScopeId }) {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.fontSettings);
    const [confirming, setConfirming] = useState<keyof typeof CONFIRM_TEXT | null>(null);
    const confirmRef = useRef<HTMLButtonElement>(null);
    const textId = useId();

    useEffect(() => {
        if (confirming) {
            confirmRef.current?.focus();
        }
    }, [confirming]);

    const atDefaults = atScopeDefaults(settings, scope);
    const tab = SCOPE_LABELS[scope].tab;

    if (confirming) {
        const text = CONFIRM_TEXT[confirming];
        return (
            <div className="footer-confirm" role="alertdialog" aria-label={text.action} aria-describedby={textId}>
                <p id={textId}>{text.question}</p>
                <button
                    ref={confirmRef}
                    type="button"
                    className="reset-button primary danger"
                    onClick={() => {
                        dispatch(confirming === "reset" ? everythingReset() : everythingFactoryRestored());
                        setConfirming(null);
                    }}
                >
                    {text.action}
                </button>
                <button type="button" className="reset-button" onClick={() => setConfirming(null)}>
                    Cancel
                </button>
            </div>
        );
    }

    const saveButton = (
        <button
            type="button"
            className="reset-button primary"
            disabled={atDefaults}
            title={`Saves the current ${tab} settings as the ${tab} defaults`}
            onClick={() => dispatch(defaultsSaved(scope))}
        >
            Set as default
        </button>
    );

    if (scope === "app") {
        const allAtDefaults = FONT_SCOPE_IDS.every((each) => atScopeDefaults(settings, each));
        const allAtFactory = FONT_SCOPE_IDS.every((each) => atScopeFactory(settings, each));
        return (
            <>
                {saveButton}
                <button
                    type="button"
                    className="reset-button"
                    disabled={allAtDefaults}
                    title="Every tab goes back to its own saved defaults"
                    onClick={() => setConfirming("reset")}
                >
                    Reset all to my defaults
                </button>
                <button
                    type="button"
                    className="reset-button"
                    disabled={allAtFactory}
                    title="Every tab goes back to the original settings and all saved defaults are forgotten"
                    onClick={() => setConfirming("factory")}
                >
                    Restore all factory settings
                </button>
            </>
        );
    }

    return (
        <>
            {saveButton}
            <button
                type="button"
                className="reset-button"
                disabled={atDefaults}
                title={`Returns the ${tab} tab to its saved defaults`}
                onClick={() => dispatch(scopeReset(scope))}
            >
                Reset to defaults
            </button>
            <button
                type="button"
                className="reset-button"
                disabled={atScopeFactory(settings, scope)}
                title={`Makes the ${tab} tab follow Application again and forgets its saved defaults`}
                onClick={() => dispatch(scopeFactoryRestored(scope))}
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

interface FontFieldsProps {
    scope: FontScopeId;
    /** The values in use, resolved from the Application settings where the part follows them. */
    values: FontGroupSettings;
    /** The part's own choices. Left out on the Application tab, which follows nothing. */
    own?: FontOverrides;
    fontNote?: string;
    onFont: (value: string) => void;
    onScale: (value: number) => void;
    onWeight: (value: number) => void;
    onInheritChange?: (field: FontField, inherit: boolean) => void;
}

function FontFields({ scope, values, own, fontNote, onFont, onScale, onWeight, onInheritChange }: FontFieldsProps) {
    const fonts = fontsFor(scope);
    const font = findFont(fonts, values.font);
    const labels = SCOPE_LABELS[scope];
    const id = useId();

    const previewStyle: CSSProperties = { fontFamily: font.stack, ...weightStyle(resolveWeight(font, values.weight)) };
    const strong = weightStyle(resolveWeight(font, strongWeight(values.weight)));
    const anySimulated = WEIGHT_STEPS.some((weight) => resolveWeight(font, weight).simulated);

    function source(field: FontField) {
        if (!own || !onInheritChange) {
            return null;
        }
        return <InheritToggle inherited={own[field] === undefined} onChange={(inherit) => onInheritChange(field, inherit)} />;
    }

    return (
        <>
            <div className="font-fields-row">
                <div className="field">
                    <div className="field-label-row">
                        <label htmlFor={`${id}-font`}>Font</label>
                        {source("font")}
                    </div>
                    <select id={`${id}-font`} value={font.id} onChange={(e) => onFont(e.target.value)}>
                        {fonts.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                    {fontNote && <p className="field-note">{fontNote}</p>}
                </div>

                <div className="field">
                    <div className="field-label-row">
                        <label htmlFor={`${id}-size`}>Size</label>
                        {source("scale")}
                    </div>
                    <div className="size-control">
                        <button
                            type="button"
                            aria-label={`Smaller ${labels.tab.toLowerCase()} text`}
                            disabled={values.scale <= FONT_SCALE_MIN}
                            onClick={() => onScale(values.scale - FONT_SCALE_STEP)}
                        >
                            A−
                        </button>
                        <input
                            id={`${id}-size`}
                            type="range"
                            min={FONT_SCALE_MIN}
                            max={FONT_SCALE_MAX}
                            step={FONT_SCALE_STEP}
                            value={values.scale}
                            aria-valuetext={`${values.scale}%`}
                            onChange={(e) => onScale(Number(e.target.value))}
                        />
                        <button
                            type="button"
                            aria-label={`Larger ${labels.tab.toLowerCase()} text`}
                            disabled={values.scale >= FONT_SCALE_MAX}
                            onClick={() => onScale(values.scale + FONT_SCALE_STEP)}
                        >
                            A+
                        </button>
                        <output htmlFor={`${id}-size`}>{values.scale}%</output>
                    </div>
                </div>
            </div>

            <fieldset className="field weight-options">
                <legend>Weight</legend>
                {own && <div className="weight-source">{source("weight")}</div>}
                {WEIGHT_STEPS.map((weight) => {
                    const resolved = resolveWeight(font, weight);
                    return (
                        <label key={weight}>
                            <input
                                type="radio"
                                name={`${id}-weight`}
                                value={weight}
                                checked={values.weight === weight}
                                onChange={() => onWeight(weight)}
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

            <div className={`font-preview font-preview-${scope}`} aria-label="Preview" role="group">
                {scope === "app" && (
                    <div style={{ ...previewStyle, fontSize: `calc(16px * ${values.scale / 100})` }}>
                        <div className="font-preview-heading" style={strong}>
                            Options
                        </div>
                        <p>The header, this window and every part that follows Application.</p>
                    </div>
                )}
                {scope === "menu" && (
                    <div style={{ ...previewStyle, fontSize: `calc(15px * ${values.scale / 100})` }}>
                        <div style={strong}>
                            <LevelLabel id="13" /> Methods and classes
                        </div>
                        <div className="font-preview-indent">
                            <LevelLabel id="13.1" /> Variables and types
                        </div>
                    </div>
                )}
                {scope === "code" && (
                    <pre className="code-island" style={{ ...previewStyle, fontSize: `calc(15px * ${values.scale / 100})` }}>
                        <code>{'var greeting = "Hello, C#!";\nConsole.WriteLine(greeting);'}</code>
                    </pre>
                )}
                {scope === "content" && (
                    <div style={{ ...previewStyle, fontSize: `calc(16px * ${values.scale / 100})` }}>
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

/** Shows whether a field follows Application or is the part's own, and switches between the two. */
function InheritToggle({ inherited, onChange }: { inherited: boolean; onChange: (inherit: boolean) => void }) {
    return (
        <span className="field-source-row">
            {!inherited && <span className="field-source custom">Custom</span>}
            <label className="inherit-toggle">
                <input type="checkbox" checked={inherited} onChange={(e) => onChange(e.target.checked)} />
                Same as Application
            </label>
        </span>
    );
}
