import { type FontSettingsState, initialFontSettings, normaliseFontSettings } from "./fontSettingsSlice";

const STORAGE_KEY = "csharp-tutorial:font-settings:v1";

export function loadFontSettings(): FontSettingsState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? normaliseFontSettings(JSON.parse(raw) as Partial<FontSettingsState>) : initialFontSettings;
    } catch {
        return initialFontSettings;
    }
}

export function saveFontSettings(settings: FontSettingsState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Storage can be full or disabled (private mode); the settings then last only for this visit.
    }
}
