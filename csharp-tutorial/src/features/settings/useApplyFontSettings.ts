import { useAppSelector } from "../../app/hooks";
import { CODE_FONTS, findFont, nearestWeight, TEXT_FONTS } from "./fonts";
import { useEffect } from "react";

/** Writes the font settings to CSS variables on <html>, which index.css and App.css read. */
export function useApplyFontSettings() {
    const settings = useAppSelector((state) => state.fontSettings);

    useEffect(() => {
        const textFont = findFont(TEXT_FONTS, settings.textFont);
        const codeFont = findFont(CODE_FONTS, settings.codeFont);
        const style = document.documentElement.style;

        style.setProperty("--sans", textFont.stack);
        style.setProperty("--heading", textFont.stack);
        style.setProperty("--mono", codeFont.stack);
        style.setProperty("--font-scale", String(settings.scale / 100));
        style.setProperty("--weight-body", String(settings.weight));
        // Headings stay a step heavier than the body text, within what the font has.
        style.setProperty("--weight-strong", String(nearestWeight(textFont, Math.max(500, settings.weight + 200))));
        style.setProperty("--weight-code", String(nearestWeight(codeFont, settings.weight)));
    }, [settings]);
}
