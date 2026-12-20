import { CODE_FONTS, findFont, nearestWeight, TEXT_FONTS } from "./fonts";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const FONT_SCALE_MIN = 80;
export const FONT_SCALE_MAX = 160;
export const FONT_SCALE_STEP = 10;

export interface FontSettingsState {
    textFont: string;
    codeFont: string;
    /** Text size as a percentage of the default. */
    scale: number;
    weight: number;
}

export const initialFontSettings: FontSettingsState = {
    textFont: "system",
    codeFont: "system-mono",
    scale: 100,
    weight: 400,
};

function clampScale(scale: number): number {
    const stepped = Math.round(scale / FONT_SCALE_STEP) * FONT_SCALE_STEP;
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, stepped));
}

/** Turns stored or partial values into valid settings, so a bad localStorage entry can't break the page. */
export function normaliseFontSettings(raw: Partial<FontSettingsState>): FontSettingsState {
    const textFont = findFont(TEXT_FONTS, raw.textFont ?? initialFontSettings.textFont);
    const codeFont = findFont(CODE_FONTS, raw.codeFont ?? initialFontSettings.codeFont);
    const scale = Number(raw.scale);
    const weight = Number(raw.weight);

    return {
        textFont: textFont.id,
        codeFont: codeFont.id,
        scale: Number.isFinite(scale) ? clampScale(scale) : initialFontSettings.scale,
        weight: nearestWeight(textFont, Number.isFinite(weight) ? weight : initialFontSettings.weight),
    };
}

const fontSettingsSlice = createSlice({
    name: "fontSettings",
    initialState: initialFontSettings,
    reducers: {
        textFontChanged(state, action: PayloadAction<string>) {
            // Keep the weight, or the closest one the new font has.
            return normaliseFontSettings({ ...state, textFont: action.payload });
        },
        codeFontChanged(state, action: PayloadAction<string>) {
            state.codeFont = findFont(CODE_FONTS, action.payload).id;
        },
        scaleChanged(state, action: PayloadAction<number>) {
            state.scale = clampScale(action.payload);
        },
        weightChanged(state, action: PayloadAction<number>) {
            state.weight = nearestWeight(findFont(TEXT_FONTS, state.textFont), action.payload);
        },
        fontSettingsReset() {
            return initialFontSettings;
        },
    },
});

export const { textFontChanged, codeFontChanged, scaleChanged, weightChanged, fontSettingsReset } = fontSettingsSlice.actions;
export default fontSettingsSlice.reducer;
