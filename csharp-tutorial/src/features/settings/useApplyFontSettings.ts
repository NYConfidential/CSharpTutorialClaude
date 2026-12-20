import { useAppSelector } from "../../app/hooks";
import { findFont, type FontOption, nearestWeight } from "./fonts";
import { type FontGroupSettings, fontsFor } from "./fontSettingsSlice";
import { useEffect } from "react";

/** Headings and other strong text stay a step heavier than the body text, within what the font has. */
export function strongWeight(font: FontOption, weight: number): number {
    return nearestWeight(font, Math.max(500, weight + 200));
}

function apply(style: CSSStyleDeclaration, prefix: string, font: FontOption, group: FontGroupSettings) {
    style.setProperty(`--${prefix}-font`, font.stack);
    style.setProperty(`--${prefix}-scale`, String(group.scale / 100));
    style.setProperty(`--${prefix}-weight`, String(group.weight));
    style.setProperty(`--${prefix}-weight-strong`, String(strongWeight(font, group.weight)));
}

/**
 * Writes the font settings to CSS variables on <html>, which index.css and App.css read. The content settings fill the
 * page-wide variables; the contents menu and the code boxes switch to their own ones in App.css.
 */
export function useApplyFontSettings() {
    const { menu, code, content } = useAppSelector((state) => state.fontSettings.current);

    useEffect(() => {
        const style = document.documentElement.style;
        const contentFont = findFont(fontsFor("content"), content.font);
        const codeFont = findFont(fontsFor("code"), code.font);

        style.setProperty("--sans", contentFont.stack);
        style.setProperty("--heading", contentFont.stack);
        style.setProperty("--font-scale", String(content.scale / 100));
        style.setProperty("--weight-body", String(content.weight));
        style.setProperty("--weight-strong", String(strongWeight(contentFont, content.weight)));

        style.setProperty("--mono", codeFont.stack);
        style.setProperty("--code-scale", String(code.scale / 100));
        style.setProperty("--weight-code", String(code.weight));

        apply(style, "menu", findFont(fontsFor("menu"), menu.font), menu);
    }, [menu, code, content]);
}
