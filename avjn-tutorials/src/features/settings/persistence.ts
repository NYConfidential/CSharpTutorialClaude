import {
    factoryFontLayers,
    FONT_FIELDS,
    type FontGroupId,
    type FontGroupSettings,
    type FontLayers,
    type FontOverrides,
    type FontSettingsState,
    normaliseAppSettings,
    normaliseCodeComments,
    normaliseCodeFullScreen,
    normaliseCodeLines,
    normaliseCodeWidth,
    normaliseContentWidth,
    normaliseHeaderScales,
    normaliseOverrides,
    normaliseRevision,
    normaliseShow,
    normaliseSpeechRate,
    normaliseSpeechVoice,
} from "./fontSettingsSlice";
import { systemScale } from "./systemSize";
import { normaliseTheme } from "./theme";

/** The defaults, which the app opens with on every visit. */
const STORAGE_KEY = "csharp-tutorial:font-settings:v4";
/** The settings last applied, which last for this visit only. */
const SESSION_KEY = "csharp-tutorial:font-settings:applied:v4";
/** The third version saved the settings in use with every change, and each tab's defaults on their own. */
const V3_STORAGE_KEY = "csharp-tutorial:font-settings:v3";
/** The second version gave the menu, code and content their own settings, with no Application settings above them. */
const V2_STORAGE_KEY = "csharp-tutorial:font-settings:v2";
/** The first version kept one set of settings for the whole page. */
const V1_STORAGE_KEY = "csharp-tutorial:font-settings:v1";

/** Settings saved before the Content width or the Code tab's own settings existed lack them; they open at the factory values. */
type StoredLayers = Partial<Record<"app" | FontGroupId, Partial<FontGroupSettings>>> & {
    theme?: unknown;
    followSystemSize?: unknown;
    contentWidth?: unknown;
    fitScreen?: unknown;
    headingScale?: unknown;
    headerScales?: unknown;
    codeLines?: unknown;
    codeFullScreen?: unknown;
    showExamples?: unknown;
    examplesRevision?: unknown;
    showExercises?: unknown;
    exercisesRevision?: unknown;
    codeWidth?: unknown;
    codeComments?: unknown;
    speechRate?: unknown;
    speechVoice?: unknown;
};

interface V3FontSettings {
    current?: StoredLayers;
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
    const followSystemSize = raw?.followSystemSize === true;
    // The system size may have changed since the settings were saved, so it is read again.
    const app = followSystemSize ? { ...raw?.app, scale: systemScale() } : raw?.app;
    return {
        theme: normaliseTheme(raw?.theme),
        app: normaliseAppSettings(app),
        followSystemSize,
        menu: normaliseOverrides("menu", raw?.menu),
        code: normaliseOverrides("code", raw?.code),
        content: normaliseOverrides("content", raw?.content),
        // Settings saved before "Fit to screen" measured the width against a fixed column, so theirs starts at 100%.
        contentWidth: normaliseContentWidth(raw?.fitScreen === undefined ? undefined : raw.contentWidth),
        fitScreen: raw?.fitScreen === true,
        // Settings saved with one heading size give it to every level.
        headerScales: normaliseHeaderScales(raw?.headerScales, raw?.headingScale),
        codeLines: normaliseCodeLines(raw?.codeLines),
        codeFullScreen: normaliseCodeFullScreen(raw?.codeFullScreen),
        showExamples: normaliseShow(raw?.showExamples),
        examplesRevision: normaliseRevision(raw?.examplesRevision),
        showExercises: normaliseShow(raw?.showExercises),
        exercisesRevision: normaliseRevision(raw?.exercisesRevision),
        codeWidth: normaliseCodeWidth(raw?.codeWidth),
        codeComments: normaliseCodeComments(raw?.codeComments),
        speechRate: normaliseSpeechRate(raw?.speechRate),
        speechVoice: normaliseSpeechVoice(raw?.speechVoice),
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

/** The settings version 2 had in use become the defaults; the saved defaults it had are dropped, as nothing returns to them now. */
export function migrateV2FontSettings(v2: V2FontSettings): FontLayers {
    const own = (group: FontGroupId) => v2Overrides(group, v2.current?.[group]);
    return { ...factoryFontLayers, menu: own("menu"), code: own("code"), content: own("content") };
}

/** The one old setting was for the whole page, which is what the Application settings are now. */
export function migrateV1FontSettings(v1: V1FontSettings): FontLayers {
    const app = normaliseAppSettings({ font: v1.textFont, scale: v1.scale, weight: v1.weight });
    const code = normaliseOverrides("code", { font: v1.codeFont });

    return parseLayers({ app, code: code.font && code.font !== "system-mono" ? code : {} });
}

function readJson<T>(storage: Storage, key: string): T | null {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
}

/** The saved defaults, or what an older version had in use, so the page looks as it did before. */
function loadDefaults(): FontLayers {
    const v4 = readJson<StoredLayers>(localStorage, STORAGE_KEY);
    if (v4) {
        return parseLayers(v4);
    }
    const v3 = readJson<V3FontSettings>(localStorage, V3_STORAGE_KEY);
    if (v3) {
        return parseLayers(v3.current);
    }
    const v2 = readJson<V2FontSettings>(localStorage, V2_STORAGE_KEY);
    if (v2) {
        return migrateV2FontSettings(v2);
    }
    const v1 = readJson<V1FontSettings>(localStorage, V1_STORAGE_KEY);
    return v1 ? migrateV1FontSettings(v1) : factoryFontLayers;
}

/** The app opens with what was applied earlier in this visit, or else with the defaults. */
export function loadFontSettings(): FontSettingsState {
    let defaults = factoryFontLayers;
    try {
        defaults = loadDefaults();
    } catch {
        // A broken entry falls back to the factory values.
    }
    let applied = defaults;
    try {
        const session = readJson<StoredLayers>(sessionStorage, SESSION_KEY);
        if (session) {
            applied = parseLayers(session);
        }
    } catch {
        // Ignored the same way.
    }
    return { current: applied, applied, defaults };
}

/** Writes the defaults for every visit and the applied settings for this one. Unapplied changes are not kept. */
export function saveFontSettings(settings: FontSettingsState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.defaults));
        localStorage.removeItem(V3_STORAGE_KEY);
        localStorage.removeItem(V2_STORAGE_KEY);
        localStorage.removeItem(V1_STORAGE_KEY);
    } catch {
        // Storage can be full or disabled (private mode); the defaults then last only for this visit.
    }
    try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(settings.applied));
    } catch {
        // Ignored the same way.
    }
}
