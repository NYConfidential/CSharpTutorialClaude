import { CODE_FONTS, findFont, type FontOption, nearestWeight, TEXT_FONTS } from "./fonts";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const FONT_SCALE_MIN = 80;
export const FONT_SCALE_MAX = 160;
export const FONT_SCALE_STEP = 10;

/** The three parts of the page that each have their own font settings. */
export type FontGroupId = "menu" | "code" | "content";

export const FONT_GROUP_IDS: readonly FontGroupId[] = ["menu", "code", "content"];

export interface FontGroupSettings {
    font: string;
    /** Text size as a percentage of the default. */
    scale: number;
    weight: number;
}

export type FontGroups = Record<FontGroupId, FontGroupSettings>;

export interface FontSettingsState {
    /** The settings in use now. */
    current: FontGroups;
    /** What "Reset to defaults" returns to, once the user has pressed "Set as default". Null means the factory values. */
    savedDefaults: FontGroups | null;
}

/** The menu and the content can use any text font; the code boxes only monospace ones. */
export function fontsFor(group: FontGroupId): readonly FontOption[] {
    return group === "code" ? CODE_FONTS : TEXT_FONTS;
}

export const factoryFontGroups: FontGroups = {
    menu: { font: "system", scale: 100, weight: 400 },
    code: { font: "system-mono", scale: 100, weight: 400 },
    content: { font: "system", scale: 100, weight: 400 },
};

export const initialFontSettings: FontSettingsState = {
    current: factoryFontGroups,
    savedDefaults: null,
};

function clampScale(scale: number): number {
    const stepped = Math.round(scale / FONT_SCALE_STEP) * FONT_SCALE_STEP;
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
}

/** Turns stored or partial values into valid settings, so a bad localStorage entry can't break the page. */
export function normaliseFontGroup(group: FontGroupId, raw: Partial<FontGroupSettings> | undefined): FontGroupSettings {
    const fallback = factoryFontGroups[group];
    const font = findFont(fontsFor(group), typeof raw?.font === "string" ? raw.font : fallback.font);
    const scale = Number(raw?.scale);
    const weight = Number(raw?.weight);

    return {
        font: font.id,
        scale: Number.isFinite(scale) ? clampScale(scale) : fallback.scale,
        // Keep only weights the font really has.
        weight: nearestWeight(font, Number.isFinite(weight) ? weight : fallback.weight),
    };
}

export function normaliseFontGroups(raw: Partial<Record<FontGroupId, Partial<FontGroupSettings>>> | undefined): FontGroups {
    return {
        menu: normaliseFontGroup("menu", raw?.menu),
        code: normaliseFontGroup("code", raw?.code),
        content: normaliseFontGroup("content", raw?.content),
    };
}

export function sameFontGroups(a: FontGroups, b: FontGroups): boolean {
    return FONT_GROUP_IDS.every(
        (id) => a[id].font === b[id].font && a[id].scale === b[id].scale && a[id].weight === b[id].weight,
    );
}

/** The defaults the user saved, or the factory values if they never did. */
export function effectiveDefaults(state: FontSettingsState): FontGroups {
    return state.savedDefaults ?? factoryFontGroups;
}

interface GroupPayload<T> {
    group: FontGroupId;
    value: T;
}

const fontSettingsSlice = createSlice({
    name: "fontSettings",
    initialState: initialFontSettings,
    reducers: {
        fontChanged(state, action: PayloadAction<GroupPayload<string>>) {
            const { group, value } = action.payload;
            // Keep the weight, or the closest one the new font has.
            state.current[group] = normaliseFontGroup(group, { ...state.current[group], font: value });
        },
        scaleChanged(state, action: PayloadAction<GroupPayload<number>>) {
            state.current[action.payload.group].scale = clampScale(action.payload.value);
        },
        weightChanged(state, action: PayloadAction<GroupPayload<number>>) {
            const { group, value } = action.payload;
            const font = findFont(fontsFor(group), state.current[group].font);
            state.current[group].weight = nearestWeight(font, value);
        },
        /** Saves the current settings of all three groups as the user's own defaults. */
        defaultsSaved(state) {
            state.savedDefaults = sameFontGroups(state.current, factoryFontGroups) ? null : normaliseFontGroups(state.current);
        },
        /** Returns to the user's saved defaults, or to the factory values if none were saved. */
        fontSettingsReset(state) {
            state.current = effectiveDefaults(state);
        },
        /** Returns to the original values and forgets the user's saved defaults. */
        factorySettingsRestored() {
            return initialFontSettings;
        },
    },
});

export const { fontChanged, scaleChanged, weightChanged, defaultsSaved, fontSettingsReset, factorySettingsRestored } =
    fontSettingsSlice.actions;
export default fontSettingsSlice.reducer;
