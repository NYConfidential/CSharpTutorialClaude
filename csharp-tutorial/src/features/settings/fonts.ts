// Self-hosted variable fonts (bundled from npm, no third-party CDN). A @font-face file is only downloaded once a font is in use.
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/fira-code/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "@fontsource-variable/lexend/wght.css";
import "@fontsource-variable/literata/wght.css";
import "@fontsource-variable/source-code-pro/wght.css";
import "@fontsource-variable/source-serif-4/wght.css";

export interface FontOption {
    id: string;
    label: string;
    /** The CSS font-family stack. */
    stack: string;
    /** Weights this font really has, lightest first. Variable fonts list every step in their range. */
    weights: readonly number[];
}

export const WEIGHT_NAMES: Record<number, string> = {
    100: "Thin",
    200: "Extra-light",
    300: "Light",
    400: "Regular",
    500: "Medium",
    600: "Semi-bold",
    700: "Bold",
    800: "Extra-bold",
    900: "Black",
};

function range(min: number, max: number): number[] {
    const steps: number[] = [];
    for (let w = min; w <= max; w += 100) {
        steps.push(w);
    }
    return steps;
}

export const TEXT_FONTS: readonly FontOption[] = [
    { id: "system", label: "System default", stack: 'system-ui, "Segoe UI", Roboto, sans-serif', weights: [300, 400, 600, 700] },
    { id: "inter", label: "Inter", stack: '"Inter Variable", system-ui, sans-serif', weights: range(100, 900) },
    {
        id: "atkinson",
        label: "Atkinson Hyperlegible",
        stack: '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif',
        weights: range(200, 800),
    },
    { id: "lexend", label: "Lexend", stack: '"Lexend Variable", system-ui, sans-serif', weights: range(100, 900) },
    { id: "source-serif", label: "Source Serif", stack: '"Source Serif 4 Variable", Georgia, serif', weights: range(200, 900) },
    { id: "literata", label: "Literata", stack: '"Literata Variable", Georgia, serif', weights: range(200, 900) },
    { id: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif", weights: [400, 700] },
    { id: "verdana", label: "Verdana", stack: "Verdana, Geneva, sans-serif", weights: [400, 700] },
    { id: "georgia", label: "Georgia", stack: 'Georgia, "Times New Roman", serif', weights: [400, 700] },
    {
        id: "jetbrains-mono",
        label: "JetBrains Mono (monospace)",
        stack: '"JetBrains Mono Variable", monospace',
        weights: range(100, 800),
    },
];

export const CODE_FONTS: readonly FontOption[] = [
    { id: "system-mono", label: "System monospace", stack: "ui-monospace, Consolas, monospace", weights: [400, 700] },
    {
        id: "jetbrains-mono",
        label: "JetBrains Mono",
        stack: '"JetBrains Mono Variable", ui-monospace, monospace',
        weights: range(100, 800),
    },
    { id: "fira-code", label: "Fira Code", stack: '"Fira Code Variable", ui-monospace, monospace', weights: range(300, 700) },
    {
        id: "source-code-pro",
        label: "Source Code Pro",
        stack: '"Source Code Pro Variable", ui-monospace, monospace',
        weights: range(200, 900),
    },
    { id: "courier", label: "Courier New", stack: '"Courier New", Courier, monospace', weights: [400, 700] },
];

export function findFont(fonts: readonly FontOption[], id: string): FontOption {
    return fonts.find((font) => font.id === id) ?? fonts[0];
}

/** The weight the font has that is closest to the one asked for (the heavier one on a tie). */
export function nearestWeight(font: FontOption, weight: number): number {
    return font.weights.reduce((best, w) => (Math.abs(w - weight) <= Math.abs(best - weight) ? w : best));
}
