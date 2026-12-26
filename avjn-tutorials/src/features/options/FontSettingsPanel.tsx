import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { tutorialUrl } from "../../app/tutorials";
import { Tag } from "../../components/Tag";
import {
    canSpeak,
    getVoiceList,
    refreshVoices,
    SAMPLE_ID,
    speak,
    statusOf,
    stopIfSpeaking,
    stopSpeaking,
    subscribe,
    subscribeVoices,
} from "../narration/speech";
import {
    ALL_LANGUAGES,
    languageOf,
    loadVoiceLanguage,
    saveVoiceLanguage,
    shownLanguage,
    voiceLanguages,
} from "../narration/voiceLanguages";
import { findFont, resolveWeight, strongWeight, WEIGHT_NAMES, WEIGHT_STEPS } from "../settings/fonts";
import {
    baseRestored,
    CODE_COMMENTS,
    CODE_FALLBACK_FONT,
    CODE_LINES,
    CODE_WIDTH_MAX,
    CODE_WIDTH_MIN,
    CODE_WIDTH_STEP,
    codeCommentsChanged,
    codeFontFromApp,
    codeFullScreenChanged,
    codeLinesChanged,
    codeWidthChanged,
    CONTENT_WIDTH_MAX,
    CONTENT_WIDTH_MIN,
    CONTENT_WIDTH_STEP,
    contentWidthChanged,
    differsFromBase,
    effectiveScale,
    effectiveWidth,
    FACTORY_CODE_WIDTH,
    FACTORY_SPEECH_RATE,
    fieldCustomised,
    fieldInherited,
    fitScreenChanged,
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
    resolveGroup,
    sameAsBase,
    sameLayers,
    scaleChanged,
    showExamplesChanged,
    showExercisesChanged,
    SPEECH_RATE_MAX,
    SPEECH_RATE_MIN,
    SPEECH_RATE_STEP,
    speechRateChanged,
    speechVoiceChanged,
    systemRestored,
    themeChanged,
    weightChanged,
} from "../settings/fontSettingsSlice";
import { systemScale } from "../settings/systemSize";
import { THEMES } from "../settings/theme";
import { useShowUsage } from "../usage/owner";
import { UsagePanel } from "../usage/UsagePanel";
import { Description } from "./Description";
import { HeaderSizeFields } from "./HeaderSizeFields";
import { CODE_COMMENTS_LABELS, CODE_LINES_LABELS, THEME_LABELS } from "./labels";
import { MenuPreview } from "./MenuPreview";
import { BadgeSizeField, RowSpacingField } from "./MenuSliderFields";
import { ShareButton } from "./ShareButton";
import { type Viewer, VIEWER_TITLES } from "./viewers";
import {
    type CSSProperties,
    type KeyboardEvent,
    type ReactNode,
    useEffect,
    useId,
    useRef,
    useState,
    useSyncExternalStore,
} from "react";

const SCOPE_LABELS: Record<FontScopeId, { tab: string; heading: string; hint: string }> = {
    app: {
        tab: "Application",
        heading: "Application",
        hint: "The base font, font size and weight for the whole app. Menu, Code and Contents follow these unless you give them their own. The header and this Options window use them too.",
    },
    menu: {
        tab: "Menu",
        heading: "Contents menu",
        hint: "The tree of modules and lessons on the left, and the sizes of the headers.",
    },
    code: {
        tab: "Code",
        heading: "Code boxes",
        hint: "Code examples and their output: fonts (only monospace ones), the width code is formatted for, long lines and the Full screen button.",
    },
    content: {
        tab: "Contents",
        heading: "Lesson content",
        hint: "Lesson text, and the width of the lesson column with everything in it.",
    },
};

/** The tabs of the Options window: one for each part of the app with its own fonts, and, for the owner, Azure usage. */
export type OptionsTab = FontScopeId | "usage";

const OPTIONS_TABS: readonly OptionsTab[] = FONT_SCOPE_IDS;

function tabLabel(tab: OptionsTab): string {
    if (tab === "usage") return "Usage";
    return SCOPE_LABELS[tab].tab;
}

const FIELD_NAMES: Record<FontField, string> = { font: "font", scale: "font size", weight: "weight" };

/** "font and font size", "font, font size and weight". */
function listFields(fields: readonly FontField[]): string {
    const names = fields.map((field) => FIELD_NAMES[field]);
    return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function ownFields(own: FontOverrides): FontField[] {
    return FONT_FIELDS.filter((field) => own[field] !== undefined);
}

interface FontSettingsPanelProps {
    active: OptionsTab;
    onActiveChange: (tab: OptionsTab) => void;
    onOpenViewer: (viewer: Viewer) => void;
}

export function FontSettingsPanel({ active, onActiveChange, onOpenViewer }: FontSettingsPanelProps) {
    const tabRefs = useRef<Partial<Record<OptionsTab, HTMLButtonElement | null>>>({});
    const id = useId();
    const showUsage = useShowUsage();
    const tabs: readonly OptionsTab[] = showUsage ? [...OPTIONS_TABS, "usage"] : OPTIONS_TABS;

    // The tabs stay in view while the settings scroll, so a tab picked from further down starts at its top.
    const section = useRef<HTMLElement>(null);
    useEffect(() => {
        section.current?.closest(".dialog-body")?.scrollTo?.({ top: 0 });
    }, [active]);

    // Arrow keys, Home and End move between the tabs, as in the ARIA tabs pattern.
    function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const index = tabs.indexOf(active);
        const last = tabs.length - 1;
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
        if (next === undefined) {
            return;
        }
        event.preventDefault();
        const tab = tabs[(next + tabs.length) % tabs.length];
        onActiveChange(tab);
        tabRefs.current[tab]?.focus();
    }

    return (
        <Tag name="FontSettingsPanel">
            <section ref={section} className="font-settings">
                <Tag name="Tabs">
                    <div className="font-tabs" role="tablist" aria-label="Options">
                        {tabs.map((tab) => (
                            <Tag key={tab} name="Tab">
                                <button
                                    ref={(el) => {
                                        tabRefs.current[tab] = el;
                                    }}
                                    type="button"
                                    role="tab"
                                    id={`${id}-tab-${tab}`}
                                    aria-controls={`${id}-panel-${tab}`}
                                    aria-selected={active === tab}
                                    tabIndex={active === tab ? 0 : -1}
                                    data-label={tabLabel(tab)}
                                    onClick={() => onActiveChange(tab)}
                                    onKeyDown={onTabKeyDown}
                                >
                                    {tabLabel(tab)}
                                </button>
                            </Tag>
                        ))}
                    </div>
                </Tag>

                {tabs.map((tab) => (
                    <Tag key={tab} name="TabPanel">
                        <div
                            role="tabpanel"
                            id={`${id}-panel-${tab}`}
                            aria-labelledby={`${id}-tab-${tab}`}
                            hidden={active !== tab}
                            className="font-group"
                        >
                            {active === tab && <TabContent tab={tab} onOpenViewer={onOpenViewer} />}
                        </div>
                    </Tag>
                ))}

                {FONT_GROUP_IDS.some((group) => group === active) && <ScopeNote />}
            </section>
        </Tag>
    );
}

function TabContent({ tab, onOpenViewer }: { tab: OptionsTab; onOpenViewer: (viewer: Viewer) => void }) {
    switch (tab) {
        case "app":
            return <AppFields onOpenViewer={onOpenViewer} />;
        case "usage":
            return <UsagePanel />;
        default:
            return <GroupFields group={tab} />;
    }
}

/** Says what the bottom buttons do, and whether there are changes still to apply. */
function ScopeNote() {
    const { current, applied } = useAppSelector((state) => state.fontSettings);
    const pending = !sameLayers(current, applied);

    return (
        <Tag name="ScopeNote">
            <div className="scope-note">
                <p className={`font-defaults-note${pending ? " pending" : ""}`} role="status">
                    {pending ? "You have changes that aren\u2019t applied yet." : ""}
                </p>
                <Description name="About Apply and defaults">
                    <p className="field-note">
                        Every change shows right away. Apply keeps it, also the next time you open the app. Set as default makes
                        this tab&rsquo;s settings your own starting point, shown as 100%; on the Application tab it also makes the
                        other tabs follow Application again. Reset to defaults, there too, takes every tab back to your starting
                        point.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

function AppFields({ onOpenViewer }: { onOpenViewer: (viewer: Viewer) => void }) {
    const dispatch = useAppDispatch();
    const layers = useAppSelector((state) => state.fontSettings.current);

    return (
        <Tag name="AppFields">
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
                    <Description name="About the other tabs">
                        <ul>
                            {FONT_GROUP_IDS.map((group) => {
                                const own = ownFields(layers[group]);
                                return (
                                    <li key={group}>
                                        <span className="app-follower-name">{SCOPE_LABELS[group].tab}</span>{" "}
                                        {own.length === 0 ? (
                                            <span className="field-source">follows all settings</span>
                                        ) : own.length === FONT_FIELDS.length ? (
                                            <span className="field-source custom">own font, font size and weight</span>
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
                    </Description>
                </div>
                <ShowFields />
                {canSpeak && <SpeechRateField />}
                {canSpeak && <SpeechVoiceField />}
                <ThemeField />
                {/* Here, not under the panel as on the other tabs, so that the reset stays the very last thing. */}
                <ScopeNote />
                <AppActions onOpenViewer={onOpenViewer} />
                <SystemDefaultField />
            </>
        </Tag>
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
                ? `Application uses ${appFont.label}, which isn't monospace, so code uses ${findFont(fontsFor("code"), CODE_FALLBACK_FONT).label}. Font size and weight follow Application as usual.`
                : `Application uses ${appFont.label}, which is monospace, so code uses it too.`;
    }

    return (
        <Tag name="GroupFields">
            <>
                {/* First, so that the whole sample is in view as soon as the tab opens. */}
                {group === "menu" && <MenuPreview />}
                <ScopeHeading scope={group} />
                <Description name="About following Application">
                    <p className="field-note">
                        {custom.length === 0
                            ? "Follows the Application settings."
                            : `${custom.length === FONT_FIELDS.length ? "Uses its own font, font size and weight." : `Own ${listFields(custom)}; the rest follows Application.`} Turn on Same as Application to follow it again.`}
                    </p>
                </Description>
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
                >
                    {group === "content" && (
                        <div className="field">
                            <FontSizeField
                                scope="content"
                                values={values}
                                sample={<FontPreview scope="content" values={values} />}
                                source={
                                    <InheritToggle
                                        inherited={own.scale === undefined}
                                        onChange={(inherit) =>
                                            dispatch(
                                                inherit
                                                    ? fieldInherited({ group, field: "scale" })
                                                    : fieldCustomised({ group, field: "scale" }),
                                            )
                                        }
                                    />
                                }
                                onScale={(value) => dispatch(scaleChanged({ scope: group, value }))}
                            />
                        </div>
                    )}
                </FontFields>
                {group === "menu" && <HeaderSizeFields />}
                {group === "content" && <ContentWidthField />}
                {group === "code" && <CodeLinesField />}
                {group === "code" && <CodeWidthField />}
                {group === "code" && <CodeCommentsField />}
                {group === "code" && <CodeFullScreenField />}
            </>
        </Tag>
    );
}

/**
 * The width of the lesson column: text, headings, code boxes, quizzes and the Quizzes and Interview Questions pages.
 * Only the Contents tab has it, so it has no "Same as Application" switch; Reset to defaults on the Application tab takes it back to the saved default.
 */
function ContentWidthField() {
    const dispatch = useAppDispatch();
    const width = useAppSelector((state) => state.fontSettings.current.contentWidth);
    const fitScreen = useAppSelector((state) => state.fontSettings.current.fitScreen);
    const realWidth = useAppSelector((state) => effectiveWidth(state.fontSettings.current));
    const id = useId();
    const set = (value: number) => dispatch(contentWidthChanged(value));

    return (
        <Tag name="ContentWidthField">
            <div className="field content-width-field">
                <div className="field-label-row">
                    <label htmlFor={`${id}-width`}>Width</label>
                    <label className="inherit-toggle">
                        <input
                            type="checkbox"
                            checked={fitScreen}
                            onChange={(e) => dispatch(fitScreenChanged(e.target.checked))}
                        />
                        Fit to screen
                    </label>
                </div>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label="Narrower lesson column"
                        disabled={width <= CONTENT_WIDTH_MIN}
                        onClick={() => set(width - CONTENT_WIDTH_STEP)}
                    >
                        <span aria-hidden="true">{"\u2192\u2190"}</span>
                    </button>
                    <input
                        id={`${id}-width`}
                        type="range"
                        min={CONTENT_WIDTH_MIN}
                        max={CONTENT_WIDTH_MAX}
                        step={CONTENT_WIDTH_STEP}
                        value={width}
                        aria-valuetext={`${width}%`}
                        onChange={(e) => set(Number(e.target.value))}
                    />
                    <button
                        type="button"
                        aria-label="Wider lesson column"
                        disabled={width >= CONTENT_WIDTH_MAX}
                        onClick={() => set(width + CONTENT_WIDTH_STEP)}
                    >
                        <span aria-hidden="true">{"\u2190\u2192"}</span>
                    </button>
                    <output htmlFor={`${id}-width`}>{width}%</output>
                </div>
                <div className={`width-sample${fitScreen ? " fit" : ""}`} aria-label="Width preview" role="group">
                    <p style={{ width: `${realWidth}%` }}>
                        Variables hold values your program works with. Each one has a type, a name and a value.
                    </p>
                </div>
                <Description name="About lesson width">
                    <p className="field-note">
                        How much of the room for the lesson its text, code boxes and quizzes take. Above 100% the page scrolls
                        sideways. Fit to screen fills the screen, with only a small margin at the edges.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

/**
 * The width the C# examples are formatted for, from 40 to 120 characters, shown as 50% to 150% of the factory 80. Only the Code tab has it, so it has no "Same
 * as Application" switch; Reset to defaults on the Application tab sets it back to 80.
 */
function CodeWidthField() {
    const dispatch = useAppDispatch();
    const width = useAppSelector((state) => state.fontSettings.current.codeWidth);
    const baseWidth = useAppSelector((state) => state.fontSettings.current.base.codeWidth);
    const id = useId();
    const set = (value: number) => dispatch(codeWidthChanged(value));
    const percent = Math.round((width * 100) / FACTORY_CODE_WIDTH);

    return (
        <Tag name="CodeWidthField">
            <div className="field code-width-field">
                <div className="field-label-row">
                    <label htmlFor={`${id}-code-width`}>Format code for</label>
                    {width !== baseWidth && <span className="field-source custom">Custom</span>}
                </div>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label="Format code for fewer characters a line"
                        disabled={width <= CODE_WIDTH_MIN}
                        onClick={() => set(width - CODE_WIDTH_STEP)}
                    >
                        <span aria-hidden="true">{"\u2212"}</span>
                    </button>
                    <input
                        id={`${id}-code-width`}
                        type="range"
                        min={CODE_WIDTH_MIN}
                        max={CODE_WIDTH_MAX}
                        step={CODE_WIDTH_STEP}
                        value={width}
                        aria-valuetext={`${percent}%, ${width} characters a line`}
                        onChange={(e) => set(Number(e.target.value))}
                    />
                    <button
                        type="button"
                        aria-label="Format code for more characters a line"
                        disabled={width >= CODE_WIDTH_MAX}
                        onClick={() => set(width + CODE_WIDTH_STEP)}
                    >
                        <span aria-hidden="true">+</span>
                    </button>
                    <output htmlFor={`${id}-code-width`}>{percent}%</output>
                </div>
                <Description name="About code width">
                    <p className="field-note">
                        Lays out the C# examples, as CSharpier would, for lines of at most {width} characters: a smaller width
                        breaks long statements over more lines, a larger one keeps more on each line. The code boxes always take
                        the whole width of the lesson; Long lines above says what happens to a line that is still too long for its
                        box.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

/**
 * Where an output comment, such as "// Output 1: …" at the end of a line that prints, shows. Every other comment
 * explains the code and always sits on its own line above it, so this setting never moves one. Only the Code tab has
 * it, so it has no "Same as Application" switch; Reset to defaults on the Application tab sets it back to the line below when the line is too long.
 */
function CodeCommentsField() {
    const dispatch = useAppDispatch();
    const codeComments = useAppSelector((state) => state.fontSettings.current.codeComments);
    const baseComments = useAppSelector((state) => state.fontSettings.current.base.codeComments);
    const id = useId();

    return (
        <Tag name="CodeCommentsField">
            <fieldset className="field code-lines-options">
                <legend>Output comments</legend>
                {codeComments !== baseComments && (
                    <div className="weight-source">
                        <span className="field-source custom">Custom</span>
                    </div>
                )}
                {CODE_COMMENTS.map((value) => (
                    <label key={value} className="choice">
                        <input
                            type="radio"
                            name={`${id}-comments`}
                            value={value}
                            checked={codeComments === value}
                            onChange={() => dispatch(codeCommentsChanged(value))}
                        />
                        <span>{CODE_COMMENTS_LABELS[value].label}</span>
                    </label>
                ))}
                <Description name="About output comments">
                    <ul>
                        {CODE_COMMENTS.map((value) => (
                            <li key={value}>
                                <strong>{CODE_COMMENTS_LABELS[value].label}:</strong> {CODE_COMMENTS_LABELS[value].hint}
                            </li>
                        ))}
                    </ul>
                    <p className="field-note">
                        For the comment that shows what a line prints, such as <code>// Output 1: Hello</code>. A comment that
                        explains the code is always on its own line above it, whatever is chosen here.
                    </p>
                </Description>
            </fieldset>
        </Tag>
    );
}

/**
 * What long code lines do. Only the Code tab has it, so it has no "Same as Application" switch; Reset to defaults on the
 * Application tab sets it back to wrapping on narrow screens.
 */
function CodeLinesField() {
    const dispatch = useAppDispatch();
    const codeLines = useAppSelector((state) => state.fontSettings.current.codeLines);
    const baseLines = useAppSelector((state) => state.fontSettings.current.base.codeLines);
    const id = useId();

    return (
        <Tag name="CodeLinesField">
            <fieldset className="field code-lines-options">
                <legend>Long lines</legend>
                {codeLines !== baseLines && (
                    <div className="weight-source">
                        <span className="field-source custom">Custom</span>
                    </div>
                )}
                {CODE_LINES.map((value) => (
                    <label key={value} className="choice">
                        <input
                            type="radio"
                            name={`${id}-lines`}
                            value={value}
                            checked={codeLines === value}
                            onChange={() => dispatch(codeLinesChanged(value))}
                        />
                        <span>{CODE_LINES_LABELS[value].label}</span>
                    </label>
                ))}
                <Description name="About long lines">
                    <ul>
                        {CODE_LINES.map((value) => (
                            <li key={value}>
                                <strong>{CODE_LINES_LABELS[value].label}:</strong> {CODE_LINES_LABELS[value].hint}
                            </li>
                        ))}
                    </ul>
                </Description>
            </fieldset>
        </Tag>
    );
}

/**
 * Whether examples and exercises have a Full screen button. Only the Code tab has it; Reset to defaults on the
 * Application tab shows the button again.
 */
function CodeFullScreenField() {
    const dispatch = useAppDispatch();
    const codeFullScreen = useAppSelector((state) => state.fontSettings.current.codeFullScreen);
    const baseFullScreen = useAppSelector((state) => state.fontSettings.current.base.codeFullScreen);

    return (
        <Tag name="CodeFullScreenField">
            <div className="field code-fullscreen-field">
                <div className="field-label-row">
                    <label className="choice">
                        <input
                            type="checkbox"
                            checked={codeFullScreen}
                            onChange={(e) => dispatch(codeFullScreenChanged(e.target.checked))}
                        />
                        <span>Full screen button on examples and exercises</span>
                    </label>
                    {codeFullScreen !== baseFullScreen && <span className="field-source custom">Custom</span>}
                </div>
                <Description name="About the Full screen button">
                    <p className="field-note">
                        Opens the example and its output, or the exercise, over the whole screen, which suits a phone held
                        sideways. Back, Escape or the × button close it.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

/** Light or dark. Only the Application tab has it: it is for the whole app. */
function ThemeField() {
    const dispatch = useAppDispatch();
    const theme = useAppSelector((state) => state.fontSettings.current.theme);
    const baseTheme = useAppSelector((state) => state.fontSettings.current.base.theme);
    const id = useId();

    return (
        <Tag name="ThemeField">
            <fieldset className="field code-lines-options">
                <legend>Theme</legend>
                {theme !== baseTheme && (
                    <div className="weight-source">
                        <span className="field-source custom">Custom</span>
                    </div>
                )}
                {THEMES.map((value) => (
                    <label key={value} className="choice">
                        <input
                            type="radio"
                            name={`${id}-theme`}
                            value={value}
                            checked={theme === value}
                            onChange={() => dispatch(themeChanged(value))}
                        />
                        <span>{THEME_LABELS[value]}</span>
                    </label>
                ))}
            </fieldset>
        </Tag>
    );
}

/** Only the Application tab has it: the way back to the device's own settings, on every tab. It asks first. */
function SystemDefaultField() {
    const dispatch = useAppDispatch();
    const [asking, setAsking] = useState(false);

    function reset() {
        dispatch(systemRestored(systemScale()));
        setAsking(false);
    }

    return (
        <Tag name="SystemDefaultField">
            <div className="field">
                {asking ? (
                    <div className="system-reset-confirm" role="alertdialog" aria-label="Reset to system default?">
                        <p>
                            <strong>Reset everything?</strong> Every setting on every tab follows this device again, and your
                            saved defaults are erased. This can&rsquo;t be undone.
                        </p>
                        <button type="button" className="reset-button primary" onClick={reset}>
                            OK
                        </button>
                        <button type="button" className="reset-button" autoFocus onClick={() => setAsking(false)}>
                            Cancel
                        </button>
                    </div>
                ) : (
                    <>
                        <button type="button" className="reset-button" onClick={() => setAsking(true)}>
                            Reset to system default
                        </button>
                        <Description name="About system default">
                            <p className="field-note">
                                Puts every setting on every tab back to follow this device. Set as default, below, then saves your
                                own starting point for the whole app.
                            </p>
                        </Description>
                    </>
                )}
            </div>
        </Tag>
    );
}

/** Only the Application tab has these: they are about the lessons, not about fonts. */
function ShowFields() {
    const dispatch = useAppDispatch();
    const { showExamples, showExercises, base } = useAppSelector((state) => state.fontSettings.current);

    const fields = [
        { label: "Show examples", checked: showExamples, usual: base.showExamples, change: showExamplesChanged },
        { label: "Show exercises", checked: showExercises, usual: base.showExercises, change: showExercisesChanged },
    ];

    return (
        <Tag name="ShowFields">
            <div className="field">
                {fields.map(({ label, checked, usual, change }) => (
                    <div key={label} className="field-label-row">
                        <label className="choice">
                            <input type="checkbox" checked={checked} onChange={(e) => dispatch(change(e.target.checked))} />
                            <span>{label}</span>
                        </label>
                        {checked !== usual && <span className="field-source custom">Custom</span>}
                    </div>
                ))}
                <Description name="About examples and exercises">
                    <p className="field-note">
                        Shows or hides every example or exercise in all tutorials. Each one still opens and hides on its own.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

/** The Application tab's buttons that open or send something, boxed together right above Reset to system default. */
function AppActions({ onOpenViewer }: { onOpenViewer: (viewer: Viewer) => void }) {
    return (
        <Tag name="AppActions">
            <div className="field app-actions">
                {(Object.keys(VIEWER_TITLES) as Viewer[]).map((viewer) => (
                    <button
                        key={viewer}
                        type="button"
                        className="reset-button"
                        aria-haspopup="dialog"
                        onClick={() => onOpenViewer(viewer)}
                    >
                        {VIEWER_TITLES[viewer]}
                    </button>
                ))}
                <ShareButton
                    label="Share app"
                    title="AVJN Tutorials"
                    url={new URL(tutorialUrl(null), window.location.href).href}
                />
            </div>
        </Tag>
    );
}

/** How fast the Listen button reads. Only the Application tab has it: it is about the lessons, like the Show boxes. */
function SpeechRateField() {
    const dispatch = useAppDispatch();
    const rate = useAppSelector((state) => state.fontSettings.current.speechRate);
    const id = useId();
    const set = (value: number) => dispatch(speechRateChanged(value));
    const shown = `${Math.round(rate * 100)}%`;

    return (
        <Tag name="SpeechRateField">
            <div className="field speech-rate-field">
                <div className="field-label-row">
                    <label htmlFor={`${id}-rate`}>Narration speed</label>
                    {rate !== FACTORY_SPEECH_RATE && <span className="field-source custom">Custom</span>}
                </div>
                <div className="size-control">
                    <button
                        type="button"
                        aria-label="Slower narration"
                        disabled={rate <= SPEECH_RATE_MIN}
                        onClick={() => set(rate - SPEECH_RATE_STEP)}
                    >
                        <span aria-hidden="true">{"\u2212"}</span>
                    </button>
                    <input
                        id={`${id}-rate`}
                        type="range"
                        min={SPEECH_RATE_MIN}
                        max={SPEECH_RATE_MAX}
                        step={SPEECH_RATE_STEP}
                        value={rate}
                        aria-valuetext={shown}
                        onChange={(e) => set(Number(e.target.value))}
                    />
                    <button
                        type="button"
                        aria-label="Faster narration"
                        disabled={rate >= SPEECH_RATE_MAX}
                        onClick={() => set(rate + SPEECH_RATE_STEP)}
                    >
                        <span aria-hidden="true">+</span>
                    </button>
                    <output htmlFor={`${id}-rate`}>{shown}</output>
                </div>
                <Description name="About narration speed">
                    <p className="field-note">The speed of the voice behind the Play button, from the next sentence it reads.</p>
                </Description>
            </div>
        </Tag>
    );
}

const SAMPLE_TEXT = "This is how the tutorial will sound when it is read aloud.";

/** Which of the device's voices reads. Beside the speed, on the Application tab. */
function SpeechVoiceField() {
    const dispatch = useAppDispatch();
    const chosen = useAppSelector((state) => state.fontSettings.current.speechVoice);
    const voices = useSyncExternalStore(subscribeVoices, getVoiceList);
    const id = useId();
    const playing = useSyncExternalStore(subscribe, () => statusOf(SAMPLE_ID)) !== "idle";

    // The sample stops when the voice changes, by a pick, Cancel or Reset, and when the tab is left.
    useEffect(() => () => stopIfSpeaking(SAMPLE_ID), [chosen]);

    const [picked, setPicked] = useState(loadVoiceLanguage);
    const [found, setFound] = useState<number | null>(null);
    const language = shownLanguage(picked, voices);

    // The chosen voice stays listed in another language too, since it is still the one that reads.
    const listed = voices.filter(
        (voice) => language === ALL_LANGUAGES || languageOf(voice) === language || voice.voiceURI === chosen,
    );

    // A voice this device doesn't have shows as Default, which is what speaks in its place.
    const shown = voices.some((voice) => voice.voiceURI === chosen) ? chosen : "";

    return (
        <Tag name="SpeechVoiceField">
            <div className="field speech-voice-field">
                <div className="field-label-row">
                    <label htmlFor={`${id}-language`}>Voice language</label>
                </div>
                <div className="voice-control">
                    <select
                        id={`${id}-language`}
                        value={language}
                        onChange={(e) => {
                            setPicked(e.target.value);
                            saveVoiceLanguage(e.target.value);
                        }}
                    >
                        <option value={ALL_LANGUAGES}>All voices</option>
                        {voiceLanguages(voices).map(({ code, name }) => (
                            <option key={code} value={code}>
                                {name}
                            </option>
                        ))}
                    </select>
                    <button type="button" className="reset-button voice-refresh" onClick={() => setFound(refreshVoices())}>
                        Refresh voices
                    </button>
                </div>
                <p className="field-note" role="status">
                    {found !== null &&
                        `The browser reports ${found} ${found === 1 ? "voice" : "voices"}. If a new one is missing, close the browser completely and open it again.`}
                </p>
                <div className="field-label-row">
                    <label htmlFor={`${id}-voice`}>Voice</label>
                    {chosen !== "" && <span className="field-source custom">Custom</span>}
                </div>
                <div className="voice-control">
                    <select id={`${id}-voice`} value={shown} onChange={(e) => dispatch(speechVoiceChanged(e.target.value))}>
                        <option value="">Default</option>
                        {listed.map((voice) => (
                            <option key={voice.voiceURI} value={voice.voiceURI}>
                                {voice.name} ({voice.lang})
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="reset-button"
                        onClick={() => (playing ? stopSpeaking() : speak({ id: SAMPLE_ID, chunks: [SAMPLE_TEXT] }, () => null))}
                    >
                        {playing ? "Stop sample" : "Play sample"}
                    </button>
                </div>
                <Description name="About voices">
                    <p className="field-note">
                        A voice on this device, used from the next sentence read. The tutorials are in English, so a voice for
                        another language may sound odd.
                    </p>
                </Description>
            </div>
        </Tag>
    );
}

function ScopeHeading({ scope }: { scope: FontScopeId }) {
    const labels = SCOPE_LABELS[scope];
    return (
        <>
            <h4 className="font-group-heading">{labels.heading}</h4>
            <Description name={`About ${labels.heading.toLowerCase()}`}>
                <p className="field-note">{labels.hint}</p>
            </Description>
        </>
    );
}

interface FontDefaultsButtonsProps {
    tab: OptionsTab;
    onSetDefault: (tab: FontScopeId) => void;
    onApply: () => void;
    onClose: () => void;
}

/**
 * The bottom row of the Options window: Set as default on the settings tabs, then Apply and Close. Set as default saves
 * what the tab shows as the user's own default, so its sliders read 100%. Apply keeps the settings on screen, for this
 * visit and every later one, and Close closes the window, the same as the × button. The Application tab also has Reset
 * to defaults, which takes every tab back to the saved defaults; like any change it waits for Apply.
 */
export function FontDefaultsButtons({ tab, onSetDefault, onApply, onClose }: FontDefaultsButtonsProps) {
    const dispatch = useAppDispatch();
    const { current, applied } = useAppSelector((state) => state.fontSettings);
    const pending = !sameLayers(current, applied);
    const scope = FONT_SCOPE_IDS.find((id) => id === tab);

    return (
        <Tag name="FooterButtons">
            <>
                {tab === "app" && (
                    <button
                        type="button"
                        className="reset-button"
                        disabled={sameAsBase(current)}
                        title="Shows your defaults on every tab. Apply keeps them."
                        onClick={() => dispatch(baseRestored())}
                    >
                        Reset to defaults
                    </button>
                )}
                {scope && (
                    <button
                        type="button"
                        className="reset-button"
                        disabled={!differsFromBase(current, scope)}
                        title={
                            scope === "app"
                                ? "Saves these as the default for the whole app; the other tabs follow them"
                                : "Saves this tab’s settings as your default, shown as 100%"
                        }
                        onClick={() => onSetDefault(scope)}
                    >
                        Set as default
                    </button>
                )}
                <button
                    type="button"
                    className="reset-button primary footer-push"
                    disabled={!pending}
                    title="Keeps these settings, also the next time you open the app"
                    onClick={onApply}
                >
                    Apply
                </button>
                <button type="button" className="reset-button" title="Closes the Options window" onClick={onClose}>
                    Close
                </button>
            </>
        </Tag>
    );
}

/** Inline styles that draw a weight the way the page will, outline included when the font lacks it. */
function weightStyle(weight: { weight: number; stroke: string }): CSSProperties {
    return { fontWeight: weight.weight, WebkitTextStrokeWidth: weight.stroke };
}

interface FontSizeFieldProps {
    scope: FontScopeId;
    values: FontGroupSettings;
    source: ReactNode;
    /** Shown above the slider. */
    sample?: ReactNode;
    onScale: (value: number) => void;
}

/** The size slider. On the Contents tab it sizes the text alone, as the headers have sizes of their own. */
function FontSizeField({ scope, values, source, sample, onScale }: FontSizeFieldProps) {
    const labels = SCOPE_LABELS[scope];
    const label = scope === "content" ? "Content font size" : "Font size";
    const id = useId();

    return (
        <Tag name="FontSizeField">
            <div className="field">
                <div className="field-label-row">
                    <label htmlFor={`${id}-size`}>{label}</label>
                    {source}
                </div>
                {sample}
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
        </Tag>
    );
}

/** A sample of a part's text in its font, weight and real size. */
function FontPreview({ scope, values }: { scope: FontScopeId; values: FontGroupSettings }) {
    const font = findFont(fontsFor(scope), values.font);
    const size = useAppSelector((state) => effectiveScale(state.fontSettings.current, scope)) / 100;
    const previewStyle: CSSProperties = { fontFamily: font.stack, ...weightStyle(resolveWeight(font, values.weight)) };
    const strong = weightStyle(resolveWeight(font, strongWeight(values.weight)));

    return (
        <Tag name="FontPreview">
            <div className={`font-preview font-preview-${scope}`} aria-label="Preview" role="group">
                {scope === "app" && (
                    <div style={{ ...previewStyle, fontSize: `calc(16px * ${size})` }}>
                        <div className="font-preview-heading" style={strong}>
                            Example
                        </div>
                        <p>The quick brown fox jumps over the lazy dog. 0123456789</p>
                    </div>
                )}
                {scope === "code" && (
                    <pre className="code-island" style={{ ...previewStyle, fontSize: `calc(15px * ${size})` }}>
                        <code>
                            {
                                'var greeting = "Hello, C#!";\nConsole.WriteLine($"{greeting} This line is long, to show how long lines wrap or scroll.");'
                            }
                        </code>
                    </pre>
                )}
                {scope === "content" && (
                    <div style={{ ...previewStyle, fontSize: `calc(16px * ${size})` }}>
                        <p>Variables hold values your program works with. 0123456789</p>
                    </div>
                )}
            </div>
        </Tag>
    );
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
    /** What goes between the font and the weight. */
    children?: ReactNode;
}

function FontFields({ scope, values, own, fontNote, onFont, onScale, onWeight, onInheritChange, children }: FontFieldsProps) {
    const fonts = fontsFor(scope);
    const font = findFont(fonts, values.font);
    const id = useId();

    const anySimulated = WEIGHT_STEPS.some((weight) => resolveWeight(font, weight).simulated);

    function source(field: FontField) {
        if (!own || !onInheritChange) {
            return null;
        }
        return <InheritToggle inherited={own[field] === undefined} onChange={(inherit) => onInheritChange(field, inherit)} />;
    }

    return (
        <Tag name="FontFields">
            <>
                <div className="font-fields-row">
                    <div className="field">
                        <div className="field-label-row">
                            <label htmlFor={`${id}-font`}>Font</label>
                            {source("font")}
                        </div>
                        <select id={`${id}-font`} value={font.id} onChange={(e) => onFont(e.target.value)}>
                            {fonts.map((option) => (
                                <option key={option.id} value={option.id} style={{ fontFamily: option.stack }}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {fontNote && (
                            <Description name="About the code font">
                                <p className="field-note">{fontNote}</p>
                            </Description>
                        )}
                    </div>

                    {scope !== "content" && (
                        <FontSizeField scope={scope} values={values} source={source("scale")} onScale={onScale} />
                    )}
                </div>

                {scope === "menu" ? (
                    <>
                        <BadgeSizeField />
                        <RowSpacingField />
                    </>
                ) : (
                    scope !== "content" && <FontPreview scope={scope} values={values} />
                )}

                {children}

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
                                <span className="weight-example" style={{ fontFamily: font.stack, ...weightStyle(resolved) }}>
                                    Example
                                </span>
                                {resolved.simulated && <span className="weight-simulated">(simulated)</span>}
                            </label>
                        );
                    })}
                    {anySimulated && (
                        <Description name="About simulated weights">
                            <p className="weight-note">
                                {font.label} doesn&rsquo;t have the weights marked simulated, so they are drawn with a thin
                                outline.
                            </p>
                        </Description>
                    )}
                </fieldset>
            </>
        </Tag>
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
