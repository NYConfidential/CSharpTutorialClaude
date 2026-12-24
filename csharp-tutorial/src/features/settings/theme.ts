/** Light or dark, as chosen in Options, or "system" to follow the device. */
export type Theme = "system" | "light" | "dark";

export const THEMES: readonly Theme[] = ["system", "light", "dark"];
export const FACTORY_THEME: Theme = "system";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** A stored theme made valid; a missing one follows the device, as the app always did. */
export function normaliseTheme(raw: unknown): Theme {
    return THEMES.find((value) => value === raw) ?? FACTORY_THEME;
}

/**
 * Sets data-theme on <html> to "light" or "dark", which every dark style in the app reads. With "system" it changes
 * with the device's setting; the returned function stops watching that.
 */
export function applyTheme(theme: Theme): () => void {
    const dark = window.matchMedia(DARK_QUERY);

    const set = () => {
        document.documentElement.dataset.theme = theme === "system" ? (dark.matches ? "dark" : "light") : theme;
    };

    set();
    dark.addEventListener("change", set);
    return () => dark.removeEventListener("change", set);
}
