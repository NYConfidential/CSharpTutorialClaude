import { findFont, nearestWeight } from "./fonts";
import { type FontGroups, type FontSettingsState, fontsFor, initialFontSettings, normaliseFontGroups } from "./fontSettingsSlice";

const STORAGE_KEY = "csharp-tutorial:font-settings:v2";
/** The first version kept one set of settings for the whole page. */
const LEGACY_STORAGE_KEY = "csharp-tutorial:font-settings:v1";

interface StoredFontSettings {
    current?: Partial<FontGroups>;
    savedDefaults?: Partial<FontGroups> | null;
}

interface LegacyFontSettings {
    textFont?: string;
    codeFont?: string;
    scale?: number;
    weight?: number;
}

function parse(raw: StoredFontSettings): FontSettingsState {
    return {
        current: normaliseFontGroups(raw.current),
        savedDefaults: raw.savedDefaults ? normaliseFontGroups(raw.savedDefaults) : null,
    };
}

/** Maps the old single setting onto all three groups, so nobody loses the choice they made. */
export function migrateLegacyFontSettings(legacy: LegacyFontSettings): FontSettingsState {
    const weight = Number(legacy.weight);
    const codeFont = findFont(fontsFor("code"), legacy.codeFont ?? "");
    const text = { font: legacy.textFont, scale: legacy.scale, weight: legacy.weight };

    return parse({
        current: {
            menu: text,
            content: text,
            // The code used to take the text weight, or the closest one the code font has.
            code: {
                font: legacy.codeFont,
                scale: legacy.scale,
                weight: Number.isFinite(weight) ? nearestWeight(codeFont, weight) : undefined,
            },
        } as Partial<FontGroups>,
    });
}

export function loadFontSettings(): FontSettingsState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            return parse(JSON.parse(raw) as StoredFontSettings);
        }
        const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
            return migrateLegacyFontSettings(JSON.parse(legacy) as LegacyFontSettings);
        }
    } catch {
        // A broken entry falls back to the factory values.
    }
    return initialFontSettings;
}

export function saveFontSettings(settings: FontSettingsState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
        // Storage can be full or disabled (private mode); the settings then last only for this visit.
    }
}
