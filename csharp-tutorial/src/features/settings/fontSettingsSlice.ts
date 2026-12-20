import { CODE_FONTS, type FontOption, nearestWeight, TEXT_FONTS } from "./fonts";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const FONT_SCALE_MIN = 80;
export const FONT_SCALE_MAX = 160;
export const FONT_SCALE_STEP = 10;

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
    app: FontGroupSettings;
    menu: FontOverrides;
    code: FontOverrides;
    content: FontOverrides;
}

/** What "Reset to defaults" returns to, for each tab on its own. Null means that tab's factory values. */
export interface SavedFontDefaults {
    app: FontGroupSettings | null;
    menu: FontOverrides | null;
    code: FontOverrides | null;
    content: FontOverrides | null;
}

export interface FontSettingsState {
    /** The settings in use now. */
    current: FontLayers;
    savedDefaults: SavedFontDefaults;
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
export const factoryFontLayers: FontLayers = { app: factoryAppSettings, menu: {}, code: {}, content: {} };

export const noSavedDefaults: SavedFontDefaults = { app: null, menu: null, code: null, content: null };

export const initialFontSettings: FontSettingsState = {
    current: factoryFontLayers,
    savedDefaults: noSavedDefaults,
};

function clampScale(scale: number): number {
    const stepped = Math.round(scale / FONT_SCALE_STEP) * FONT_SCALE_STEP;
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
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

export function hasOverrides(overrides: FontOverrides): boolean {
    return FONT_FIELDS.some((field) => overrides[field] !== undefined);
}

/** A tab's defaults: the ones the user saved, or the factory values if they never did. */
export function scopeDefaults(state: FontSettingsState, scope: FontScopeId): FontOverrides {
    return state.savedDefaults[scope] ?? factoryFontLayers[scope];
}

export function atScopeDefaults(state: FontSettingsState, scope: FontScopeId): boolean {
    return sameSettings(state.current[scope], scopeDefaults(state, scope));
}

export function atScopeFactory(state: FontSettingsState, scope: FontScopeId): boolean {
    return state.savedDefaults[scope] === null && sameSettings(state.current[scope], factoryFontLayers[scope]);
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

/** The tab's current settings as its saved defaults, or null when they are its factory values anyway. */
function savedCopy(state: FontSettingsState, scope: FontScopeId): FontOverrides | null {
    const current = state.current[scope];
    return sameSettings(current, factoryFontLayers[scope]) ? null : { ...current };
}

const fontSettingsSlice = createSlice({
    name: "fontSettings",
    initialState: initialFontSettings,
    reducers: {
        // The new font simulates the chosen weight if it lacks it, so the weight is kept.
        fontChanged(state, action: PayloadAction<ScopePayload<string>>) {
            setField(state, action.payload.scope, "font", action.payload.value);
        },
        scaleChanged(state, action: PayloadAction<ScopePayload<number>>) {
            setField(state, action.payload.scope, "scale", action.payload.value);
        },
        weightChanged(state, action: PayloadAction<ScopePayload<number>>) {
            setField(state, action.payload.scope, "weight", action.payload.value);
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
        /** Makes every field of a part follow the Application again. Its saved defaults are kept. */
        groupInherited(state, action: PayloadAction<FontGroupId>) {
            state.current[action.payload] = {};
        },
        /** Saves the current settings of one tab as that tab's own defaults. */
        defaultsSaved(state, action: PayloadAction<FontScopeId>) {
            const scope = action.payload;
            (state.savedDefaults as Record<FontScopeId, FontOverrides | null>)[scope] = savedCopy(state, scope);
        },
        /** Returns one tab to its saved defaults, or to its factory values if none were saved. */
        scopeReset(state, action: PayloadAction<FontScopeId>) {
            const scope = action.payload;
            (state.current as Record<FontScopeId, FontOverrides>)[scope] = { ...scopeDefaults(state, scope) };
        },
        /** Returns one tab to its factory values and forgets that tab's saved defaults. */
        scopeFactoryRestored(state, action: PayloadAction<FontScopeId>) {
            const scope = action.payload;
            (state.current as Record<FontScopeId, FontOverrides>)[scope] = { ...factoryFontLayers[scope] };
            state.savedDefaults[scope] = null;
        },
        /** Returns every tab, the Application included, to its own saved defaults. */
        everythingReset(state) {
            for (const scope of FONT_SCOPE_IDS) {
                (state.current as Record<FontScopeId, FontOverrides>)[scope] = { ...scopeDefaults(state, scope) };
            }
        },
        /** Returns every tab to the original values and forgets all saved defaults. */
        everythingFactoryRestored() {
            return initialFontSettings;
        },
    },
});

export const {
    fontChanged,
    scaleChanged,
    weightChanged,
    fieldInherited,
    fieldCustomised,
    groupInherited,
    defaultsSaved,
    scopeReset,
    scopeFactoryRestored,
    everythingReset,
    everythingFactoryRestored,
} = fontSettingsSlice.actions;
export default fontSettingsSlice.reducer;
