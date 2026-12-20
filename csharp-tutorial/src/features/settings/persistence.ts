import {
    FONT_FIELDS,
    FONT_GROUP_IDS,
    type FontGroupId,
    type FontGroupSettings,
    type FontLayers,
    type FontOverrides,
    type FontScopeId,
    type FontSettingsState,
    hasOverrides,
    initialFontSettings,
    normaliseAppSettings,
    normaliseOverrides,
    type SavedFontDefaults,
} from "./fontSettingsSlice";

const STORAGE_KEY = "csharp-tutorial:font-settings:v3";
/** The second version gave the menu, code and content their own settings, with no Application settings above them. */
const V2_STORAGE_KEY = "csharp-tutorial:font-settings:v2";
/** The first version kept one set of settings for the whole page. */
const V1_STORAGE_KEY = "csharp-tutorial:font-settings:v1";

type StoredLayers = Partial<Record<FontScopeId, Partial<FontGroupSettings>>>;

interface StoredFontSettings {
    current?: StoredLayers;
    savedDefaults?: Partial<Record<keyof SavedFontDefaults, Partial<FontGroupSettings> | null>>;
}

interface V2FontSettings {
    current?: Partial<Record<FontGroupId, Partial<FontGroupSettings>>>;
    savedDefaults?: Partial<Record<FontGroupId, Partial<FontGroupSettings>>> | null;
}

interface V1FontSettings {
    textFont?: string;
    codeFont?: string;
    scale?: number;
    weight?: number;
}

function parseLayers(raw: StoredLayers | undefined): FontLayers {
    return {
        app: normaliseAppSettings(raw?.app),
        menu: normaliseOverrides("menu", raw?.menu),
        code: normaliseOverrides("code", raw?.code),
        content: normaliseOverrides("content", raw?.content),
    };
}

function parse(raw: StoredFontSettings): FontSettingsState {
    const saved = raw.savedDefaults;
    const savedOverrides = (group: FontGroupId) => (saved?.[group] ? normaliseOverrides(group, saved[group]) : null);

    return {
        current: parseLayers(raw.current),
        savedDefaults: {
            app: saved?.app ? normaliseAppSettings(saved.app) : null,
            menu: savedOverrides("menu"),
            code: savedOverrides("code"),
            content: savedOverrides("content"),
        },
    };
}

/** What each part used out of the box in version 2. A value still equal to it was never changed by the user. */
const V2_FACTORY: Record<FontGroupId, FontGroupSettings> = {
    menu: { font: "system", scale: 100, weight: 400 },
    code: { font: "system-mono", scale: 100, weight: 400 },
    content: { font: "system", scale: 100, weight: 400 },
};

/**
 * Turns a version 2 part into its own choices: every value the user changed is kept as the part's own, and the
 * values still at the old factory setting follow the Application, which starts at that same value. The page looks
 * exactly as it did.
 */
function v2Overrides(group: FontGroupId, raw: Partial<FontGroupSettings> | undefined): FontOverrides {
    const valid = normaliseOverrides(group, raw);
    const own: FontOverrides = {};
    for (const field of FONT_FIELDS) {
        const value = valid[field];
        if (value !== undefined && value !== V2_FACTORY[group][field]) {
            (own as Record<string, unknown>)[field] = value;
        }
    }
    return own;
}

export function migrateV2FontSettings(v2: V2FontSettings): FontSettingsState {
    const saved = v2.savedDefaults;

    const groups = (source: V2FontSettings["current"]) =>
        Object.fromEntries(FONT_GROUP_IDS.map((group) => [group, v2Overrides(group, source?.[group])])) as Record<
            FontGroupId,
            FontOverrides
        >;

    const current = groups(v2.current);
    const savedGroups = saved ? groups(saved) : null;
    // Saved defaults that are all factory values are the same as none.
    const savedFor = (group: FontGroupId) => (savedGroups && hasOverrides(savedGroups[group]) ? savedGroups[group] : null);

    return {
        current: { ...initialFontSettings.current, ...current },
        savedDefaults: {
            app: null,
            menu: savedFor("menu"),
            code: savedFor("code"),
            content: savedFor("content"),
        },
    };
}

/** The one old setting was for the whole page, which is what the Application settings are now. */
export function migrateV1FontSettings(v1: V1FontSettings): FontSettingsState {
    const app = normaliseAppSettings({ font: v1.textFont, scale: v1.scale, weight: v1.weight });
    const code = normaliseOverrides("code", { font: v1.codeFont });

    return parse({ current: { app, code: code.font && code.font !== "system-mono" ? code : {} } });
}

export function loadFontSettings(): FontSettingsState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            return parse(JSON.parse(raw) as StoredFontSettings);
        }
        const v2 = localStorage.getItem(V2_STORAGE_KEY);
        if (v2) {
            return migrateV2FontSettings(JSON.parse(v2) as V2FontSettings);
        }
        const v1 = localStorage.getItem(V1_STORAGE_KEY);
        if (v1) {
            return migrateV1FontSettings(JSON.parse(v1) as V1FontSettings);
        }
    } catch {
        // A broken entry falls back to the factory values.
    }
    return initialFontSettings;
}

export function saveFontSettings(settings: FontSettingsState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        localStorage.removeItem(V2_STORAGE_KEY);
        localStorage.removeItem(V1_STORAGE_KEY);
    } catch {
        // Storage can be full or disabled (private mode); the settings then last only for this visit.
    }
}
