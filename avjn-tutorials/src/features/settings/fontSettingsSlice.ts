import type { ContentLevel } from "../../types/lesson";
import { CODE_FONTS, type FontOption, nearestWeight, TEXT_FONTS } from "./fonts";
import { FACTORY_THEME, type Theme } from "./theme";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const FONT_SCALE_MIN = 50;
export const FONT_SCALE_MAX = 150;
export const FONT_SCALE_STEP = 5;

/** The lesson column's width as a percentage of the room beside the menu; over 100% it scrolls sideways. */
export const CONTENT_WIDTH_MIN = 50;
export const CONTENT_WIDTH_MAX = 150;
export const CONTENT_WIDTH_STEP = 5;
export const FACTORY_CONTENT_WIDTH = 100;

/** The lesson headings' size, as a percentage of their size at the chosen text size. */
export const HEADING_SCALE_MIN = 50;
export const HEADING_SCALE_MAX = 150;
export const HEADING_SCALE_STEP = 5;
export const FACTORY_HEADING_SCALE = 100;

/** The space between the contents menu's rows, as a percentage of the usual. */
export const ROW_SPACING_MIN = 50;
export const ROW_SPACING_MAX = 150;
export const ROW_SPACING_STEP = 5;
/** The lesson headers are bold until chosen otherwise. */
export const FACTORY_HEADER_WEIGHT = 700;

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
/** The slider shows these as percentages of the factory width, so 40 to 120 characters read 50% to 150% in steps of 5%. */
export const CODE_WIDTH_MIN = 40;
export const CODE_WIDTH_MAX = 120;
export const CODE_WIDTH_STEP = 4;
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

export function normaliseRowSpacing(raw: unknown): number {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.min(ROW_SPACING_MAX, Math.max(ROW_SPACING_MIN, value)) : 100;
}

/** A stored header weight made valid; a missing or unusable one is bold, as the headers always were. */
export function normaliseHeaderWeight(raw: unknown): number {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? nearestWeight(value) : FACTORY_HEADER_WEIGHT;
}

export const CONTENT_LEVELS: readonly ContentLevel[] = ["module", "lesson", "topic", "section", "subsection"];

export type HeaderSizes = Record<ContentLevel, number>;

/** Each level's stored size made valid; a level without one is at 100%. */
export function normaliseHeaderSizes(raw: unknown): HeaderSizes {
    const stored = (raw ?? {}) as Partial<Record<ContentLevel, unknown>>;
    const entries = CONTENT_LEVELS.map((level) => [level, normaliseHeadingScale(stored[level])]);
    return Object.fromEntries(entries) as HeaderSizes;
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

/** Everything Options can choose. */
export interface FontChoices {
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
    headerSizes: HeaderSizes;
    /** The space between the rows of the contents menu, on the Menu tab alone. */
    rowSpacing: number;
    /** The size of the contents menu's badges, as a percentage of the usual, on the Menu tab alone. */
    badgeSize: number;
    /** The weight of the lesson headers, one for all five levels, on the Contents tab alone. */
    headerWeight: number;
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
 * The choices in use, together with the user's own defaults. Every slider (font sizes, header sizes, lesson width,
 * narration speed) is relative to the value in `base`, so it reads 100% at the default. The one exception is a
 * part's own font size while `base` has none for that part: it is then the size itself.
 */
export interface FontLayers extends FontChoices {
    /**
     * What "Set as default" saved and "Reset to defaults" goes back to; the factory settings until then. Its slider
     * values are the real sizes that 100% stands for.
     */
    base: FontChoices;
}

/**
 * Every change shows at once, as a preview. Apply keeps the preview, for this visit and every later one.
 */
export interface FontSettingsState {
    /** The settings on screen now, applied or not. */
    current: FontLayers;
    /** The settings last applied. */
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
const factoryChoices: FontChoices = {
    theme: FACTORY_THEME,
    app: factoryAppSettings,
    followSystemSize: false,
    menu: {},
    code: {},
    content: {},
    contentWidth: FACTORY_CONTENT_WIDTH,
    fitScreen: false,
    headerSizes: normaliseHeaderSizes(undefined),
    rowSpacing: 100,
    badgeSize: 100,
    headerWeight: FACTORY_HEADER_WEIGHT,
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

export const factoryFontLayers: FontLayers = { ...factoryChoices, base: factoryChoices };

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

/** A real size, `value` percent of `unit`. */
const scaled = (unit: number, value: number) => Math.round((unit * value) / 100);

/** The font size a part really has, as a percentage of the standard size. */
export function effectiveScale(layers: FontLayers, scope: FontScopeId): number {
    const own = scope === "app" ? undefined : layers[scope].scale;
    return scope !== "app" && own !== undefined
        ? scaled(layers.base[scope].scale ?? 100, own)
        : scaled(layers.base.app.scale ?? 100, layers.app.scale);
}

/** The width the lesson column really has. Fit to screen always fills the screen. */
export function effectiveWidth(layers: FontLayers): number {
    const width = layers.fitScreen ? FACTORY_CONTENT_WIDTH : scaled(layers.base.contentWidth, layers.contentWidth);
    return Math.min(CONTENT_WIDTH_MAX, Math.max(CONTENT_WIDTH_MIN, width));
}

export function effectiveHeaderSize(layers: FontLayers, level: ContentLevel): number {
    return scaled(layers.base.headerSizes[level], layers.headerSizes[level]);
}

export function effectiveRowSpacing(layers: FontLayers): number {
    return scaled(layers.base.rowSpacing, layers.rowSpacing);
}

export function effectiveBadgeSize(layers: FontLayers): number {
    return scaled(layers.base.badgeSize, layers.badgeSize);
}

export function effectiveSpeechRate(layers: FontLayers): number {
    const rate = Math.round(layers.base.speechRate * layers.speechRate * 100) / 100;
    return Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, rate));
}

/** What each part really uses, with the real font sizes. */
export function effectiveGroups(layers: FontLayers): FontGroups & { app: FontGroupSettings } {
    const group = (id: FontGroupId) => ({ ...resolveGroup(layers, id), scale: effectiveScale(layers, id) });
    return {
        app: { ...layers.app, scale: effectiveScale(layers, "app") },
        menu: group("menu"),
        code: group("code"),
        content: group("content"),
    };
}

export function sameSettings(a: FontOverrides, b: FontOverrides): boolean {
    return FONT_FIELDS.every((field) => a[field] === b[field]);
}

function sameChoices(a: FontChoices, b: FontChoices): boolean {
    return (
        a.theme === b.theme &&
        a.followSystemSize === b.followSystemSize &&
        a.contentWidth === b.contentWidth &&
        a.fitScreen === b.fitScreen &&
        CONTENT_LEVELS.every((level) => a.headerSizes[level] === b.headerSizes[level]) &&
        a.headerWeight === b.headerWeight &&
        a.rowSpacing === b.rowSpacing &&
        a.badgeSize === b.badgeSize &&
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

export function sameLayers(a: FontLayers, b: FontLayers): boolean {
    return sameChoices(a, b) && sameChoices(a.base, b.base);
}

/** A copy that shares nothing with the state it came from. */
function copyChoices(layers: FontChoices): FontChoices {
    return {
        theme: layers.theme,
        app: { ...layers.app },
        followSystemSize: layers.followSystemSize,
        menu: { ...layers.menu },
        code: { ...layers.code },
        content: { ...layers.content },
        contentWidth: layers.contentWidth,
        fitScreen: layers.fitScreen,
        headerSizes: { ...layers.headerSizes },
        rowSpacing: layers.rowSpacing,
        badgeSize: layers.badgeSize,
        headerWeight: layers.headerWeight,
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

function copyLayers(layers: FontLayers): FontLayers {
    return { ...copyChoices(layers), base: copyChoices(layers.base) };
}

/** The defaults in `base` as choices on screen: every slider back at 100%. */
function fromBase(base: FontChoices): FontChoices {
    const choices = copyChoices(base);
    choices.app.scale = 100;
    for (const group of FONT_GROUP_IDS) {
        if (choices[group].scale !== undefined) {
            choices[group].scale = 100;
        }
    }
    choices.contentWidth = FACTORY_CONTENT_WIDTH;
    choices.headerSizes = normaliseHeaderSizes(undefined);
    choices.speechRate = FACTORY_SPEECH_RATE;
    choices.rowSpacing = 100;
    choices.badgeSize = 100;
    return choices;
}

/** The settings each tab holds. */
const TAB_KEYS: Record<FontScopeId, readonly (keyof FontChoices)[]> = {
    app: ["theme", "app", "followSystemSize", "showExamples", "showExercises", "speechRate", "speechVoice"],
    menu: ["menu", "rowSpacing", "badgeSize", "headerSizes", "headerWeight"],
    code: ["code", "codeLines", "codeWidth", "codeComments", "codeFullScreen"],
    content: ["content", "contentWidth", "fitScreen", "headerSizes", "headerWeight"],
};

function copyKeys(from: FontChoices, to: FontChoices, keys: readonly (keyof FontChoices)[]) {
    const source = copyChoices(from);
    Object.assign(to, Object.fromEntries(keys.map((key) => [key, source[key]])));
}

/** Whether a tab shows anything other than its saved defaults, so "Set as default" would change something. */
export function differsFromBase(layers: FontLayers, tab: FontScopeId): boolean {
    const merged = { ...copyChoices(layers) };
    copyKeys(fromBase(layers.base), merged, TAB_KEYS[tab]);
    return !sameChoices(layers, merged);
}

/** Whether Reset to defaults would change anything. */
export function sameAsBase(layers: FontLayers): boolean {
    return sameChoices(layers, fromBase(layers.base));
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

/** Shows `base` on every tab, and makes it the defaults on screen. */
function restore(state: FontSettingsState, base: FontChoices) {
    const { showExamples, examplesRevision, showExercises, exercisesRevision } = state.current;
    state.current = { ...fromBase(base), base: copyChoices(base) };
    Object.assign(state.current, { showExamples, examplesRevision, showExercises, exercisesRevision });
    setShow(state, "example", base.showExamples);
    setShow(state, "exercise", base.showExercises);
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
        },
        /**
         * Puts every setting on every tab back to following the device, and forgets the user's defaults. It is saved at
         * once, so the screen asks first.
         */
        systemRestored(state, action: PayloadAction<number>) {
            const system = copyChoices(factoryFontLayers);
            system.followSystemSize = true;
            // Read again on every visit.
            system.app.scale = action.payload;
            restore(state, system);
            state.applied = copyLayers(state.current);
            state.defaults = copyLayers(state.current);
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
            state.current.headerSizes[action.payload.level] = normaliseHeadingScale(action.payload.value);
        },
        rowSpacingChanged(state, action: PayloadAction<number>) {
            state.current.rowSpacing = normaliseRowSpacing(action.payload);
        },
        badgeSizeChanged(state, action: PayloadAction<number>) {
            state.current.badgeSize = normaliseRowSpacing(action.payload);
        },
        headerWeightChanged(state, action: PayloadAction<number>) {
            state.current.headerWeight = normaliseHeaderWeight(action.payload);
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
            const unit = state.current.base[group].scale ?? 100;

            const value =
                field === "scale"
                    ? (effectiveScale(state.current, group) * 100) / unit
                    : resolveGroup(state.current, group)[field];

            setField(state, group, field, value);
        },
        /** Keeps the settings on screen and opens the app with them every time. */
        changesApplied(state) {
            state.applied = copyLayers(state.current);
            state.defaults = copyLayers(state.current);
        },
        /**
         * "Set as default": what the tab shows becomes its default, and its sliders read 100% from now on. It is saved at
         * once. A part's tab saves only itself; the Application tab also makes every part follow it again.
         */
        baseSaved(state, action: PayloadAction<FontScopeId>) {
            const tab = action.payload;
            const current = state.current;
            const next = copyChoices(current);
            if (tab === "app") {
                next.app.scale = effectiveScale(current, "app");
                next.speechRate = effectiveSpeechRate(current);
                // A size changed by hand is the user's own from now on, not the device's.
                if (current.app.scale !== 100) {
                    next.followSystemSize = false;
                    current.followSystemSize = false;
                }
            } else if (next[tab].scale !== undefined) {
                next[tab].scale = effectiveScale(current, tab);
            }
            if (tab === "menu") {
                next.rowSpacing = effectiveRowSpacing(current);
                next.badgeSize = effectiveBadgeSize(current);
            }
            if (tab === "content") {
                next.contentWidth = effectiveWidth(current);
            }
            // Both tabs show the header sizes.
            if (tab === "menu" || tab === "content") {
                for (const level of CONTENT_LEVELS) {
                    next.headerSizes[level] = effectiveHeaderSize(current, level);
                }
            }
            copyKeys(next, current.base, TAB_KEYS[tab]);
            copyKeys(fromBase(current.base), current, TAB_KEYS[tab]);
            for (const saved of [state.applied, state.defaults]) {
                copyKeys(current, saved, TAB_KEYS[tab]);
                copyKeys(current.base, saved.base, TAB_KEYS[tab]);
            }
            // The other tabs follow the new Application defaults, without the adjustments made on top of the old ones.
            if (tab === "app") {
                for (const layers of [current, state.applied, state.defaults]) {
                    for (const group of FONT_GROUP_IDS) {
                        layers[group] = {};
                        layers.base[group] = {};
                    }
                }
            }
        },
        /** Shows the user's defaults on every tab. Like any change, it waits for Apply. */
        baseRestored(state) {
            restore(state, state.current.base);
        },
    },
});

export const {
    themeChanged,
    fontChanged,
    scaleChanged,
    systemRestored,
    weightChanged,
    contentWidthChanged,
    fitScreenChanged,
    headerScaleChanged,
    headerWeightChanged,
    rowSpacingChanged,
    badgeSizeChanged,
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
    baseSaved,
    baseRestored,
} = fontSettingsSlice.actions;
export default fontSettingsSlice.reducer;
