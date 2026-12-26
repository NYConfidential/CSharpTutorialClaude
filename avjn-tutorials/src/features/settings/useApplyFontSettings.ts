import { useAppSelector } from "../../app/hooks";
import { PHONE_QUERY } from "../layout/useSidebarWidth";
import { setSpeechRate, setSpeechVoice } from "../narration/speech";
import { findFont, type FontOption, resolveWeight, strongWeight } from "./fonts";
import {
    CONTENT_LEVELS,
    effectiveBadgeSize,
    effectiveGroups,
    effectiveHeaderSize,
    effectiveRowSpacing,
    effectiveSpeechRate,
    effectiveWidth,
    type FontGroupSettings,
    fontsFor,
} from "./fontSettingsSlice";
import { applyTheme } from "./theme";
import { useEffect, useMemo } from "react";

/** Sets a weight variable and its matching outline variable, which is non-zero only for a simulated weight. */
function setWeight(style: CSSStyleDeclaration, name: string, font: FontOption, weight: number) {
    const resolved = resolveWeight(font, weight);
    style.setProperty(`--weight-${name}`, String(resolved.weight));
    style.setProperty(`--stroke-${name}`, resolved.stroke);
}

function apply(style: CSSStyleDeclaration, prefix: string, font: FontOption, group: FontGroupSettings, zoomed: number) {
    style.setProperty(`--${prefix}-font`, font.stack);
    style.setProperty(`--${prefix}-scale`, String(group.scale / zoomed));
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
    const { app, menu, code, content } = useMemo(() => effectiveGroups(layers), [layers]);
    const theme = layers.theme;
    const contentWidth = effectiveWidth(layers);
    const fitScreen = layers.fitScreen;
    const codeLines = layers.codeLines;
    const codeComments = layers.codeComments;

    const speechRate = effectiveSpeechRate(layers);

    useEffect(() => applyTheme(theme), [theme]);

    useEffect(() => setSpeechRate(speechRate), [speechRate]);

    const speechVoice = layers.speechVoice;

    useEffect(() => setSpeechVoice(speechVoice), [speechVoice]);

    useEffect(() => {
        const style = document.documentElement.style;
        const contentFont = findFont(fontsFor("content"), content.font);
        const codeFont = findFont(fontsFor("code"), code.font);

        // The Application size zooms the whole page (bars, badges, buttons and spacing with the text), so each part's
        // own size is set relative to it and its text ends up the size its slider says. A phone has no width to spare,
        // so there the page only ever shrinks; above 100% the text alone grows.
        const zoom = window.matchMedia?.(PHONE_QUERY).matches ? Math.min(app.scale, 100) : app.scale;
        style.zoom = String(zoom / 100);
        style.setProperty("--ui-zoom", style.zoom);
        // The whole Application size, for the Options window, which cancels the zoom. On a phone over 100% it isn't in it.
        style.setProperty("--app-text", String(app.scale / 100));

        style.setProperty("--sans", contentFont.stack);
        style.setProperty("--heading", contentFont.stack);
        style.setProperty("--font-scale", String(content.scale / zoom));
        setWeight(style, "body", contentFont, content.weight);
        setWeight(style, "strong", contentFont, strongWeight(content.weight));

        style.setProperty("--mono", codeFont.stack);
        style.setProperty("--code-scale", String(code.scale / zoom));
        setWeight(style, "code", codeFont, code.weight);

        apply(style, "menu", findFont(fontsFor("menu"), menu.font), menu, zoom);
        style.setProperty("--content-width", String(contentWidth / 100));
        // App.css narrows the margins round the lesson by this attribute.
        document.documentElement.toggleAttribute("data-fit-screen", fitScreen);
        // --head-1 is the module headers' size, down to --head-5 for subsections; App.css picks one for each header.
        // Added above and below each row of the contents menu; each 10% is a pixel.
        style.setProperty("--row-space", `${(effectiveRowSpacing(layers) - 100) / 10}px`);
        style.setProperty("--badge-scale", String(effectiveBadgeSize(layers) / 100));
        setWeight(style, "header", contentFont, layers.headerWeight);
        CONTENT_LEVELS.forEach((level, index) =>
            style.setProperty(`--head-${index + 1}`, String(effectiveHeaderSize(layers, level) / 100)),
        );
        apply(style, "app", findFont(fontsFor("app"), app.font), app, zoom);
        // App.css wraps or scrolls long code lines by this attribute.
        document.documentElement.dataset.codeLines = codeLines;
        // App.css shows end-of-line comments beside the code or on the line below by this one.
        document.documentElement.dataset.codeComments = codeComments;
    }, [menu, code, content, app, contentWidth, fitScreen, layers, codeLines, codeComments]);
}
