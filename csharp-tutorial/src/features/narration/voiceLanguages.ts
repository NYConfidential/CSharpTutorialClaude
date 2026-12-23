/** The Language list above the Voice list in Options: it narrows the voices offered and changes nothing that is read. */

export const ALL_LANGUAGES = "all";

const STORAGE_KEY = "voice-language";

/** "en" for en-GB, and for the en_GB some Android devices report. */
export const languageOf = (voice: SpeechSynthesisVoice) => voice.lang.split(/[-_]/)[0].toLowerCase();

const names = new Intl.DisplayNames(["en"], { type: "language" });

function languageName(code: string): string {
    try {
        return names.of(code) ?? code;
    } catch {
        // Not a language code.
        return code || "Unknown";
    }
}

/** The languages the voices speak, by name. */
export function voiceLanguages(voices: SpeechSynthesisVoice[]) {
    return [...new Set(voices.map(languageOf))]
        .map((code) => ({ code, name: languageName(code) }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

/** The language to list: the one picked if the device still has it, else English, else all of them. */
export function shownLanguage(picked: string, voices: SpeechSynthesisVoice[]): string {
    const has = (code: string) => voices.some((voice) => languageOf(voice) === code);

    if (picked === ALL_LANGUAGES || has(picked)) {
        return picked;
    }

    return has("en") ? "en" : ALL_LANGUAGES;
}

/** English until the reader picks another. */
export function loadVoiceLanguage(): string {
    try {
        return localStorage.getItem(STORAGE_KEY) ?? "en";
    } catch {
        return "en";
    }
}

export function saveVoiceLanguage(code: string) {
    try {
        localStorage.setItem(STORAGE_KEY, code);
    } catch {
        // Storage is blocked: the pick lasts until the window is closed.
    }
}
