/**
 * The whole page is zoomed by the Application font size (useApplyFontSettings). Pointer positions, the window's own
 * scrolling and getBoundingClientRect are in screen pixels; offsetHeight, clientHeight, a box's scrollTop and CSS
 * lengths are in the zoomed page's pixels, which are this many screen pixels each.
 */
export function uiZoom(): number {
    return +document.documentElement.style.zoom || 1;
}
