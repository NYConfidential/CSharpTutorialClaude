import { LEVEL_NAMES } from "../curriculum/levelLabels";
import { findFont, WEIGHT_NAMES } from "../settings/fonts";
import {
    CONTENT_LEVELS,
    effectiveBadgeSize,
    effectiveHeaderSize,
    effectiveRowSpacing,
    effectiveScale,
    effectiveSpeechRate,
    effectiveWidth,
    FACTORY_CODE_WIDTH,
    FONT_GROUP_IDS,
    type FontField,
    type FontGroupId,
    type FontLayers,
    type FontScopeId,
    fontsFor,
} from "../settings/fontSettingsSlice";
import { CODE_COMMENTS_LABELS, CODE_LINES_LABELS, THEME_LABELS } from "./labels";

export interface SettingChange {
    name: string;
    from: string;
    to: string;
}

const GROUP_NAMES: Record<FontGroupId, string> = { menu: "Menu", code: "Code", content: "Contents" };

const onOff = (value: boolean) => (value ? "On" : "Off");

/** One font field as the Options window words it; a part without its own value follows Application. */
function fieldValue(layers: FontLayers, scope: FontScopeId, field: FontField): string {
    const value = layers[scope][field];
    if (value === undefined) {
        return "Same as Application";
    }
    if (field === "font") {
        return findFont(fontsFor(scope), String(value)).label;
    }
    return field === "scale" ? `${effectiveScale(layers, scope)}%` : WEIGHT_NAMES[Number(value)];
}

/** The settings that differ between the two, in the order of the Options tabs. */
export function settingChanges(before: FontLayers, after: FontLayers, voiceName: (uri: string) => string): SettingChange[] {
    const rows: SettingChange[] = [];

    const add = (name: string, read: (layers: FontLayers) => string) => {
        const from = read(before);
        const to = read(after);
        if (from !== to) {
            rows.push({ name, from, to });
        }
    };

    const addFont = (scope: FontScopeId) => {
        const named = (word: string) =>
            scope === "app" ? word : `${GROUP_NAMES[scope]} ${word.charAt(0).toLowerCase()}${word.slice(1)}`;

        add(named("Font"), (l) => fieldValue(l, scope, "font"));
        add(scope === "content" ? "Content font size" : named("Font size"), (l) => fieldValue(l, scope, "scale"));
        add(named("Weight"), (l) => fieldValue(l, scope, "weight"));
    };

    addFont("app");
    add("Font size follows system", (l) => onOff(l.followSystemSize));
    add("Show examples", (l) => onOff(l.showExamples));
    add("Show exercises", (l) => onOff(l.showExercises));
    add("Narration speed", (l) => `${Math.round(effectiveSpeechRate(l) * 100)}%`);
    add("Voice", (l) => voiceName(l.speechVoice));
    add("Theme", (l) => THEME_LABELS[l.theme]);
    FONT_GROUP_IDS.forEach(addFont);
    add("Menu row spacing", (l) => `${effectiveRowSpacing(l)}%`);
    add("Menu badge font size", (l) => `${effectiveBadgeSize(l)}%`);
    add("Long lines", (l) => CODE_LINES_LABELS[l.codeLines].label);
    add("Format code for", (l) => `${Math.round((l.codeWidth * 100) / FACTORY_CODE_WIDTH)}%`);
    add("Output comments", (l) => CODE_COMMENTS_LABELS[l.codeComments].label);
    add("Full screen button", (l) => onOff(l.codeFullScreen));
    add("Lesson width", (l) => `${effectiveWidth(l)}%`);
    add("Fit to screen", (l) => onOff(l.fitScreen));
    add("Header weight", (l) => WEIGHT_NAMES[l.headerWeight]);
    CONTENT_LEVELS.forEach((level) => add(`${LEVEL_NAMES[level]} header font size`, (l) => `${effectiveHeaderSize(l, level)}%`));
    return rows;
}
