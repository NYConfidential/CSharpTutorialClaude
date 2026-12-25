import { useAppSelector } from "../../app/hooks";
import { setSpeechRate, setSpeechVoice } from "../narration/speech";
import { findFont, type FontOption, resolveWeight, strongWeight } from "./fonts";
import { type FontGroupSettings, fontsFor, resolveGroups } from "./fontSettingsSlice";
import { applyTheme } from "./theme";
import { useEffect, useMemo } from "react";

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
 * Writes the font settings to CSS variables on <html>, which index.css and App.css read. Each part's values are
 * resolved first, so a part that follows the Application gets the Application values. The content settings fill the
 * page-wide variables; the contents menu, the code boxes and the app's own controls (header and Options window)
 * switch to their own ones in App.css. Each weight comes with a --stroke-* outline that simulates weights the font
 * does not have.
 */
export function useApplyFontSettings() {
    const layers = useAppSelector((state) => state.fontSettings.current);
    const { menu, code, content } = useMemo(() => resolveGroups(layers), [layers]);
    const app = layers.app;
    const theme = layers.theme;
    const contentWidth = layers.contentWidth;
    const fitScreen = layers.fitScreen;
    const headerScales = layers.headerScales;
    const codeLines = layers.codeLines;
    const codeComments = layers.codeComments;

    const speechRate = layers.speechRate;

    useEffect(() => applyTheme(theme), [theme]);

    useEffect(() => setSpeechRate(speechRate), [speechRate]);

    const speechVoice = layers.speechVoice;

    useEffect(() => setSpeechVoice(speechVoice), [speechVoice]);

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
        style.setProperty("--content-width", String(contentWidth / 100));
        // App.css narrows the margins round the lesson by this attribute.
        document.documentElement.toggleAttribute("data-fit-screen", fitScreen);
        // --head-1 is the module headers' size, down to --head-5 for subsections; App.css picks one for each header.
        Object.values(headerScales).forEach((scale, index) => style.setProperty(`--head-${index + 1}`, String(scale / 100)));
        apply(style, "app", findFont(fontsFor("app"), app.font), app);
        // App.css wraps or scrolls long code lines by this attribute.
        document.documentElement.dataset.codeLines = codeLines;
        // App.css shows end-of-line comments beside the code or on the line below by this one.
        document.documentElement.dataset.codeComments = codeComments;
    }, [menu, code, content, app, contentWidth, fitScreen, headerScales, codeLines, codeComments]);
}
