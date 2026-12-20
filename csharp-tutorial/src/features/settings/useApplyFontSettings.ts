import { useAppSelector } from "../../app/hooks";
import { findFont, type FontOption, resolveWeight, strongWeight } from "./fonts";
import { type FontGroupSettings, fontsFor } from "./fontSettingsSlice";
import { useEffect } from "react";

/** Sets a weight variable and its matching outline variable, which is non-zero only for a simulated weight. */
function setWeight(style: CSSStyleDeclaration, name: string, font: FontOption, weight: number) {
    const resolved = resolveWeight(font, weight);
    style.setProperty(`--weight-${name}`, String(resolved.weight));
    style.setProperty(`--stroke-${name}`, resolved.stroke);
}

function apply(style: CSSStyleDeclaration, prefix: string, font: FontOption, group: FontGroupSettings) {
    style.setProperty(`--${prefix}-font`, font.stack);
    style.setProperty(`--${prefix}-scale`, String(group.scale / 100));
    setWeight(style, `${prefix}-body`, font, group.weight);
    setWeight(style, `${prefix}-strong`, font, strongWeight(group.weight));
}

/**
 * Writes the font settings to CSS variables on <html>, which index.css and App.css read. The content settings fill the
 * page-wide variables; the contents menu and the code boxes switch to their own ones in App.css. Each weight comes
 * with a --stroke-* outline that simulates weights the font does not have.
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
        setWeight(style, "body", contentFont, content.weight);
        setWeight(style, "strong", contentFont, strongWeight(content.weight));

        style.setProperty("--mono", codeFont.stack);
        style.setProperty("--code-scale", String(code.scale / 100));
        setWeight(style, "code", codeFont, code.weight);

        apply(style, "menu", findFont(fontsFor("menu"), menu.font), menu);
    }, [menu, code, content]);
}
