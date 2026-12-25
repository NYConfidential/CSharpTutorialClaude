/** The text size browsers come with, which the app's 100% stands for. */
const STANDARD_SIZE_PX = 16;

/** The text size set in the browser or on the device, as a percentage of the standard one. */
export function systemScale(): number {
    if (typeof document === "undefined") {
        return 100;
    }
    const probe = document.createElement("span");
    // "medium" is the reader's own default size, whatever the page's styles say.
    probe.style.fontSize = "medium";
    document.documentElement.append(probe);
    const size = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return Number.isFinite(size) && size > 0 ? Math.round((size / STANDARD_SIZE_PX) * 100) : 100;
}
