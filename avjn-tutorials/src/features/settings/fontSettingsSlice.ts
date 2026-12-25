import type { ContentLevel } from "../../types/lesson";
import { CODE_FONTS, type FontOption, nearestWeight, TEXT_FONTS } from "./fonts";
import { FACTORY_THEME, type Theme } from "./theme";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const FONT_SCALE_MIN = 50;
export const FONT_SCALE_MAX = 160;
export const FONT_SCALE_STEP = 10;

/** The lesson column's width as a percentage of the room beside the menu; over 100% it scrolls sideways. */
export const CONTENT_WIDTH_MIN = 20;
export const CONTENT_WIDTH_MAX = 200;
export const CONTENT_WIDTH_STEP = 5;
export const FACTORY_CONTENT_WIDTH = 100;

/** The lesson headings' size, as a percentage of their size at the chosen text size. */
export const HEADING_SCALE_MIN = 70;
export const HEADING_SCALE_MAX = 150;
export const HEADING_SCALE_STEP = 10;
export const FACTORY_HEADING_SCALE = 100;

/**
 * What a code line too long for its box does. "auto" wraps it on narrow screens (phones, small tablets and a phone held
 * sideways), where scrolling sideways with a thumb is fiddly, and lets it scroll sideways on wider ones.
 */
export type CodeLines = "auto" | "wrap" | "scroll";

export const CODE_LINES: readonly CodeLines[] = ["auto", "wrap", "scroll"];
export const FACTORY_CODE_LINES: CodeLines = "auto";
/**
 * The line width, in characters, the C# examples are formatted for. The content holds them at 80; for any other width
 * the app shows them as CSharpier prints them at that width (see scripts/format-csharp.mjs). It changes only how the
 * code is laid out, not the size of the code boxes, which always take the whole width of the lesson column.
 */
export const CODE_WIDTH_MIN = 20;
export const CODE_WIDTH_MAX = 140;
export const CODE_WIDTH_STEP = 10;
export const FACTORY_CODE_WIDTH = 80;

/**
 * Where an output comment, such as "// Output 1: …" at the end of a line that prints, shows. "fit" puts it on the line
 * below, at the code's indent, only when the line with its comment is too long for the code box, on any screen; a line
 * that fits keeps its comment beside it. The content keeps every output comment beside its code; only the display moves
 * it. Comments that explain code are on their own line above it in the content, so this never moves them.
 */
export type CodeComments = "fit" | "below" | "beside";

export const CODE_COMMENTS: readonly CodeComments[] = ["fit", "below", "beside"];
export const FACTORY_CODE_COMMENTS: CodeComments = "fit";

/** How fast the Listen button reads, as a multiple of the voice's normal speed. */
export const SPEECH_RATE_MIN = 0.5;
export const SPEECH_RATE_MAX = 1.5;
export const SPEECH_RATE_STEP = 0.05;
export const FACTORY_SPEECH_RATE = 1;

/** Whether each code example has a Full screen button. */
export const FACTORY_CODE_FULL_SCREEN = true;

/** A stored heading size made valid; a missing or unusable one is the headings' normal size. */
export function normaliseHeadingScale(raw: unknown): number {
    const value = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(value)) {
        return FACTORY_HEADING_SCALE;
    }
    const stepped = Math.round(value / HEADING_SCALE_STEP) * HEADING_SCALE_STEP;
    return Math.min(HEADING_SCALE_MAX, Math.max(HEADING_SCALE_MIN, stepped));
}

export const CONTENT_LEVELS: readonly ContentLevel[] = ["module", "lesson", "topic", "section", "subsection"];

export type HeaderScales = Record<ContentLevel, number>;

/** Each level's stored size made valid; a level without one takes the fallback, the one size there used to be. */
export function normaliseHeaderScales(raw: unknown, fallback?: unknown): HeaderScales {
    const stored = (raw ?? {}) as Partial<Record<ContentLevel, unknown>>;
    const entries = CONTENT_LEVELS.map((level) => [level, normaliseHeadingScale(stored[level] ?? fallback)]);
    return Object.fromEntries(entries) as HeaderScales;
}

/** The three parts of the page that each have their own font settings. */
export type FontGroupId = "menu" | "code" | "content";

export const FONT_GROUP_IDS: readonly FontGroupId[] = ["menu", "code", "content"];

/** The Application settings come first: they are the base the three parts start from. */
export type FontScopeId = "app" | FontGroupId;

export const FONT_SCOPE_IDS: readonly FontScopeId[] = ["app", "menu", "code", "content"];

export interface FontGroupSettings {
    font: string;
    /** Text size as a percentage of the default. */
    scale: number;
    weight: number;
}

export type FontField = keyof FontGroupSettings;

export const FONT_FIELDS: readonly FontField[] = ["font", "scale", "weight"];

/** A part's own choices. A field that is missing follows the Application setting. */
export type FontOverrides = Partial<FontGroupSettings>;

export type FontGroups = Record<FontGroupId, FontGroupSettings>;

export interface FontLayers {
    /** Light or dark, on the Application tab alone. */
    theme: Theme;
    app: FontGroupSettings;
    /** Whether the Application font size is the one set in the browser or on the device. */
    followSystemSize: boolean;
    menu: FontOverrides;
    code: FontOverrides;
    content: FontOverrides;
    /**
     * The width of the lesson column, text and code boxes alike, as a percentage. It belongs to the Contents tab alone:
     * the Application settings have no width, so there is nothing for it to follow.
     */
    contentWidth: number;
    /** Whether the lesson fills the screen, with only a small margin at the edges. The width is then 100%. */
    fitScreen: boolean;
    /** The size of the lesson headings on top of the text size, on the Contents tab alone, like the width. */
    headerScales: HeaderScales;
    /** Long code lines, on the Code tab alone, like the width on the Contents tab. */
    codeLines: CodeLines;
    /** The Full screen button on code examples, on the Code tab alone. */
    codeFullScreen: boolean;
    /** Whether code examples start shown, on the Application tab alone. */
    showExamples: boolean;
    /** Counts the changes of showExamples; an example's own Show choice holds only until the next one. */
    examplesRevision: number;
    /** Whether exercises start shown, on the Application tab alone. */
    showExercises: boolean;
    /** Counts the changes of showExercises; an exercise's own Show choice holds only until the next one. */
    exercisesRevision: number;
    /** The width the code is formatted for, on the Code tab alone. */
    codeWidth: number;
    /** Where output comments ("// Output 1: …") show, on the Code tab alone; other comments are always above their line. */
    codeComments: CodeComments;
    /** The reading speed of the Listen button, on the Application tab alone. */
    speechRate: number;
    /** The voice that reads, by its voiceURI; "" for the device's default. On the Application tab alone. */
    speechVoice: string;
}

/**
 * Every change shows at once, as a preview. Apply keeps the preview, for this visit and every later one, and Cancel
 * goes back to what was last applied.
 */
export interface FontSettingsState {
    /** The settings on screen now, applied or not. */
    current: FontLayers;
    /** The settings last applied; Cancel returns to these. */
    applied: FontLayers;
    /** The settings the app opens with. */
    defaults: FontLayers;
}

/** The menu, the content and the Application can use any text font; the code boxes only monospace ones. */
export function fontsFor(scope: FontScopeId): readonly FontOption[] {
    return scope === "code" ? CODE_FONTS : TEXT_FONTS;
}

/** The code boxes take the Application font only when it is monospace, and fall back to this one otherwise. */
export const CODE_FALLBACK_FONT = "system-mono";

export function codeFontFromApp(appFont: string): string {
    return CODE_FONTS.some((font) => font.id === appFont) ? appFont : CODE_FALLBACK_FONT;
}

export const factoryAppSettings: FontGroupSettings = { font: "system", scale: 100, weight: 400 };

/** Out of the box every part follows the Application settings. */
export const factoryFontLayers: FontLayers = {
    theme: FACTORY_THEME,
    app: factoryAppSettings,
    followSystemSize: false,
    menu: {},
    code: {},
    content: {},
    contentWidth: FACTORY_CONTENT_WIDTH,
    fitScreen: false,
    headerScales: normaliseHeaderScales(undefined),
    codeLines: FACTORY_CODE_LINES,
    codeFullScreen: FACTORY_CODE_FULL_SCREEN,
    showExamples: false,
    examplesRevision: 0,
    showExercises: false,
    exercisesRevision: 0,
    codeWidth: FACTORY_CODE_WIDTH,
    codeComments: FACTORY_CODE_COMMENTS,
    speechRate: FACTORY_SPEECH_RATE,
    speechVoice: "",
};

export const initialFontSettings: FontSettingsState = {
    current: factoryFontLayers,
    applied: factoryFontLayers,
    defaults: factoryFontLayers,
};

function clampScale(scale: number): number {
    const stepped = Math.round(scale / FONT_SCALE_STEP) * FONT_SCALE_STEP;
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
}

/** A stored width made valid; a missing or unusable one is the factory width, as the page had before. */
export function normaliseContentWidth(raw: unknown): number {
    const value = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(value)) {
        return FACTORY_CONTENT_WIDTH;
    }
    const stepped = Math.round(value / CONTENT_WIDTH_STEP) * CONTENT_WIDTH_STEP;
    return Math.min(CONTENT_WIDTH_MAX, Math.max(CONTENT_WIDTH_MIN, stepped));
}

/** A stored long-lines choice made valid; a missing one wraps on narrow screens, as is new to the page. */
export function normaliseCodeLines(raw: unknown): CodeLines {
    return CODE_LINES.find((value) => value === raw) ?? FACTORY_CODE_LINES;
}

/** A stored comments choice made valid; a missing one moves a comment below when its line is too long, as is new to the page. */
export function normaliseCodeComments(raw: unknown): CodeComments {
    return CODE_COMMENTS.find((value) => value === raw) ?? FACTORY_CODE_COMMENTS;
}

/** A stored code width made valid; a missing or unusable one is the width the content is written at. */
export function normaliseCodeWidth(raw: unknown): number {
    const value = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(value)) {
        return FACTORY_CODE_WIDTH;
    }
    const stepped = Math.round(value / CODE_WIDTH_STEP) * CODE_WIDTH_STEP;
    return Math.min(CODE_WIDTH_MAX, Math.max(CODE_WIDTH_MIN, stepped));
}

/** A stored reading speed made valid; a missing or unusable one is the voice's normal speed. */
export function normaliseSpeechRate(raw: unknown): number {
    const value = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(value)) {
        return FACTORY_SPEECH_RATE;
    }
    // Counted in whole steps, so that sums such as 1.05 + 0.05 don't gather rounding errors.
    const perUnit = Math.round(1 / SPEECH_RATE_STEP);
    const stepped = Math.round(value * perUnit) / perUnit;
    return Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, stepped));
}

/** A stored voice made valid. One this device lacks is kept: the default speaks in its place. */
export function normaliseSpeechVoice(raw: unknown): string {
    return typeof raw === "string" ? raw : "";
}

export function normaliseCodeFullScreen(raw: unknown): boolean {
    return typeof raw === "boolean" ? raw : FACTORY_CODE_FULL_SCREEN;
}

/** A stored Show setting made valid; boxes start hidden unless it was turned on. */
export function normaliseShow(raw: unknown): boolean {
    return raw === true;
}

export function normaliseRevision(raw: unknown): number {
    const value = Number(raw);
    return Number.isInteger(value) && value > 0 ? value : 0;
}

/** One field made valid, or undefined when the stored value is missing or unusable. */
function normaliseField<F extends FontField>(scope: FontScopeId, field: F, raw: unknown): FontGroupSettings[F] | undefined {
    if (field === "font") {
        return typeof raw === "string" && fontsFor(scope).some((font) => font.id === raw)
            ? (raw as FontGroupSettings[F])
            : undefined;
    }
    const value = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(value)) {
        return undefined;
    }
    // A size snaps to the slider steps; a weight to one of the five offered weights, simulated if the font lacks it.
    return (field === "scale" ? clampScale(value) : nearestWeight(value)) as FontGroupSettings[F];
}

/** Turns stored or partial values into valid Application settings, so a bad localStorage entry can't break the page. */
export function normaliseAppSettings(raw: Partial<FontGroupSettings> | null | undefined): FontGroupSettings {
    return {
        font: normaliseField("app", "font", raw?.font) ?? factoryAppSettings.font,
        scale: normaliseField("app", "scale", raw?.scale) ?? factoryAppSettings.scale,
        weight: normaliseField("app", "weight", raw?.weight) ?? factoryAppSettings.weight,
    };
}

/** Keeps the valid fields of a part's own choices; anything else goes back to following the Application. */
export function normaliseOverrides(group: FontGroupId, raw: Partial<FontGroupSettings> | null | undefined): FontOverrides {
    const overrides: FontOverrides = {};
    for (const field of FONT_FIELDS) {
        const value = normaliseField(group, field, raw?.[field]);
        if (value !== undefined) {
            (overrides as Record<FontField, unknown>)[field] = value;
        }
    }
    return overrides;
}

/** What a part really uses: its own choice where it made one, the Application setting everywhere else. */
export function resolveGroup(layers: FontLayers, group: FontGroupId): FontGroupSettings {
    const own = layers[group];
    const app = layers.app;
    return {
        font: own.font ?? (group === "code" ? codeFontFromApp(app.font) : app.font),
        scale: own.scale ?? app.scale,
        weight: own.weight ?? app.weight,
    };
}

export function resolveGroups(layers: FontLayers): FontGroups {
    return {
        menu: resolveGroup(layers, "menu"),
        code: resolveGroup(layers, "code"),
        content: resolveGroup(layers, "content"),
    };
}

export function sameSettings(a: FontOverrides, b: FontOverrides): boolean {
    return FONT_FIELDS.every((field) => a[field] === b[field]);
}

export function sameLayers(a: FontLayers, b: FontLayers): boolean {
    return (
        a.theme === b.theme &&
        a.followSystemSize === b.followSystemSize &&
        a.contentWidth === b.contentWidth &&
        a.fitScreen === b.fitScreen &&
        CONTENT_LEVELS.every((level) => a.headerScales[level] === b.headerScales[level]) &&
        a.codeLines === b.codeLines &&
        a.codeFullScreen === b.codeFullScreen &&
        a.showExamples === b.showExamples &&
        a.showExercises === b.showExercises &&
        a.codeWidth === b.codeWidth &&
        a.codeComments === b.codeComments &&
        a.speechRate === b.speechRate &&
        a.speechVoice === b.speechVoice &&
        FONT_SCOPE_IDS.every((scope) => sameSettings(a[scope], b[scope]))
    );
}

/** A copy that shares nothing with the state it came from. */
function copyLayers(layers: FontLayers): FontLayers {
    return {
        theme: layers.theme,
        app: { ...layers.app },
        followSystemSize: layers.followSystemSize,
        menu: { ...layers.menu },
        code: { ...layers.code },
        content: { ...layers.content },
        contentWidth: layers.contentWidth,
        fitScreen: layers.fitScreen,
        headerScales: { ...layers.headerScales },
        codeLines: layers.codeLines,
        codeFullScreen: layers.codeFullScreen,
        showExamples: layers.showExamples,
        examplesRevision: layers.examplesRevision,
        showExercises: layers.showExercises,
        exercisesRevision: layers.exercisesRevision,
        codeWidth: layers.codeWidth,
        codeComments: layers.codeComments,
        speechRate: layers.speechRate,
        speechVoice: layers.speechVoice,
    };
}

interface ScopePayload<T> {
    scope: FontScopeId;
    value: T;
}

interface FieldPayload {
    group: FontGroupId;
    field: FontField;
}

function setField<F extends FontField>(state: FontSettingsState, scope: FontScopeId, field: F, raw: unknown) {
    const value = normaliseField(scope, field, raw);
    if (value !== undefined) {
        // Choosing a value in a part makes that field the part's own, even if it matches the Application.
        (state.current[scope] as FontOverrides)[field] = value;
    }
}

const SHOW_KINDS = {
    example: { show: "showExamples", revision: "examplesRevision" },
    exercise: { show: "showExercises", revision: "exercisesRevision" },
} as const;

/** A change starts a new revision, so every box of that kind follows the new setting, whatever was ticked on it before. */
function setShow(state: FontSettingsState, kind: keyof typeof SHOW_KINDS, show: boolean) {
    const keys = SHOW_KINDS[kind];
    if (state.current[keys.show] !== show) {
        state.current[keys.show] = show;
        state.current[keys.revision] = Math.max(state.current[keys.revision], state.applied[keys.revision]) + 1;
    }
}

const fontSettingsSlice = createSlice({
    name: "fontSettings",
    initialState: initialFontSettings,
    reducers: {
        themeChanged(state, action: PayloadAction<Theme>) {
            state.current.theme = action.payload;
        },
        // The new font simulates the chosen weight if it lacks it, so the weight is kept.
        fontChanged(state, action: PayloadAction<ScopePayload<string>>) {
            setField(state, action.payload.scope, "font", action.payload.value);
        },
        scaleChanged(state, action: PayloadAction<ScopePayload<number>>) {
            setField(state, action.payload.scope, "scale", action.payload.value);
            // A size picked by hand no longer follows the system.
            if (action.payload.scope === "app") {
                state.current.followSystemSize = false;
            }
        },
        /** Turning it on sets the Application font size to the system's; turning it off keeps the size on screen. */
        followSystemSizeChanged(state, action: PayloadAction<{ follow: boolean; systemScale: number }>) {
            state.current.followSystemSize = action.payload.follow;
            if (action.payload.follow) {
                setField(state, "app", "scale", action.payload.systemScale);
            }
        },
        weightChanged(state, action: PayloadAction<ScopePayload<number>>) {
            setField(state, action.payload.scope, "weight", action.payload.value);
        },
        contentWidthChanged(state, action: PayloadAction<number>) {
            state.current.contentWidth = normaliseContentWidth(action.payload);
            if (state.current.contentWidth !== FACTORY_CONTENT_WIDTH) {
                state.current.fitScreen = false;
            }
        },
        /** Turning it on also sets the width to 100%; turning it off keeps the width. */
        fitScreenChanged(state, action: PayloadAction<boolean>) {
            state.current.fitScreen = action.payload;
            if (action.payload) {
                state.current.contentWidth = FACTORY_CONTENT_WIDTH;
            }
        },
        headerScaleChanged(state, action: PayloadAction<{ level: ContentLevel; value: number }>) {
            state.current.headerScales[action.payload.level] = normaliseHeadingScale(action.payload.value);
        },
        codeLinesChanged(state, action: PayloadAction<CodeLines>) {
            state.current.codeLines = normaliseCodeLines(action.payload);
        },
        codeFullScreenChanged(state, action: PayloadAction<boolean>) {
            state.current.codeFullScreen = action.payload;
        },
        showExamplesChanged(state, action: PayloadAction<boolean>) {
            setShow(state, "example", action.payload);
        },
        showExercisesChanged(state, action: PayloadAction<boolean>) {
            setShow(state, "exercise", action.payload);
        },
        codeWidthChanged(state, action: PayloadAction<number>) {
            state.current.codeWidth = normaliseCodeWidth(action.payload);
        },
        codeCommentsChanged(state, action: PayloadAction<CodeComments>) {
            state.current.codeComments = normaliseCodeComments(action.payload);
        },
        speechRateChanged(state, action: PayloadAction<number>) {
            state.current.speechRate = normaliseSpeechRate(action.payload);
        },
        speechVoiceChanged(state, action: PayloadAction<string>) {
            state.current.speechVoice = normaliseSpeechVoice(action.payload);
        },
        /** Makes one field of a part follow the Application again. */
        fieldInherited(state, action: PayloadAction<FieldPayload>) {
            delete state.current[action.payload.group][action.payload.field];
        },
        /** Makes one field of a part its own, starting from the value it shows now. */
        fieldCustomised(state, action: PayloadAction<FieldPayload>) {
            const { group, field } = action.payload;
            setField(state, group, field, resolveGroup(state.current, group)[field]);
        },
        /** Keeps the settings on screen and opens the app with them every time; Cancel comes back to them from now on. */
        changesApplied(state) {
            state.applied = copyLayers(state.current);
            state.defaults = copyLayers(state.current);
        },
        /** Goes back to the settings last applied. */
        changesCancelled(state) {
            state.current = copyLayers(state.applied);
        },
        /** Shows the factory settings on every tab. Like any change, it waits for Apply; Cancel goes back. */
        factoryRestored(state) {
            const { showExamples, examplesRevision, showExercises, exercisesRevision } = state.current;
            state.current = copyLayers(factoryFontLayers);
            Object.assign(state.current, { showExamples, examplesRevision, showExercises, exercisesRevision });
            setShow(state, "example", factoryFontLayers.showExamples);
            setShow(state, "exercise", factoryFontLayers.showExercises);
        },
    },
});

export const {
    themeChanged,
    fontChanged,
    scaleChanged,
    followSystemSizeChanged,
    weightChanged,
    contentWidthChanged,
    fitScreenChanged,
    headerScaleChanged,
    codeLinesChanged,
    codeFullScreenChanged,
    showExamplesChanged,
    showExercisesChanged,
    codeWidthChanged,
    codeCommentsChanged,
    speechRateChanged,
    speechVoiceChanged,
    fieldInherited,
    fieldCustomised,
    changesApplied,
    changesCancelled,
    factoryRestored,
} = fontSettingsSlice.actions;
export default fontSettingsSlice.reducer;
