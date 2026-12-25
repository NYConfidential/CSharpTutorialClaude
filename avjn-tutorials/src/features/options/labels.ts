import type { CodeComments, CodeLines } from "../settings/fontSettingsSlice";
import type { Theme } from "../settings/theme";

/** The words for the choices of the Options window, shared with the list of changes shown before Apply. */
export const THEME_LABELS: Record<Theme, string> = { system: "Same as device", light: "Light", dark: "Dark" };

export const CODE_COMMENTS_LABELS: Record<CodeComments, { label: string; hint: string }> = {
    fit: {
        label: "On the line below when the line is too long",
        hint: "An output comment that would run past the edge of the box goes under its line; a short line keeps it beside.",
    },
    below: {
        label: "Always on the line below",
        hint: "Each line that prints keeps only its code, so it is as short as it can be.",
    },
    beside: { label: "Beside the code", hint: "The output comment stays at the end of the line that prints it." },
};

export const CODE_LINES_LABELS: Record<CodeLines, { label: string; hint: string }> = {
    auto: {
        label: "Wrap on narrow screens",
        hint: "Phones, small tablets and a phone held sideways wrap; wider screens scroll sideways.",
    },
    wrap: { label: "Always wrap", hint: "Long lines continue on the next line, so nothing is cut off." },
    scroll: {
        label: "Scroll sideways",
        hint: "Lines keep their exact layout; a shadow at the edge shows there is more.",
    },
};
