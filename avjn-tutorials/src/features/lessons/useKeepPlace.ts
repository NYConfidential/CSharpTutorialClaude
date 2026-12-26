import { uiZoom } from "../settings/uiZoom";
import { type RefObject, useEffect } from "react";

/** The pieces of a lesson that can hold the reader's place, from headings down to paragraphs and code boxes. */
const ANCHORS = ".node > h3, .node > h4, .subsection > :not(header, .subsection-end), .subsection section > *, .quiz fieldset";

interface Place {
    element: HTMLElement;
    /** How far the element's top was below the top of the visible lesson. */
    offset: number;
}

/**
 * Keeps the reader's place in the lesson when the window changes width: turning a tablet or phone, resizing a window
 * or moving it to another monitor. The text reflows and, below 800px, the page switches between the two-pane layout
 * (the lesson pane scrolls) and the phone layout (the whole page scrolls), so the scroll offset alone would land
 * somewhere else. The element at the top of the view is remembered while reading and brought back after the change.
 */
export function useKeepPlace(pageRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        let place: Place | null = null;
        let width = window.innerWidth;
        let frame = 0;

        function scroller(): HTMLElement | null {
            const main = pageRef.current?.closest<HTMLElement>(".app-main");
            return main && getComputedStyle(main).overflowY !== "visible" ? main : null;
        }

        function viewTop(): number {
            const header = document.querySelector(".app-header");
            const pane = scroller();
            return pane ? pane.getBoundingClientRect().top : Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
        }

        function remember() {
            // Scroll events during a width change come from the reflow, not the reader.
            if (window.innerWidth !== width || !pageRef.current) {
                return;
            }

            const top = viewTop();

            const element = Array.from(pageRef.current.querySelectorAll<HTMLElement>(ANCHORS)).find(
                (el) => el.getBoundingClientRect().bottom > top,
            );

            place = element ? { element, offset: element.getBoundingClientRect().top - top } : null;
        }

        function onScroll() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(remember);
        }

        function onResize() {
            if (window.innerWidth === width) {
                return;
            }

            width = window.innerWidth;

            if (place && place.element.isConnected) {
                const shift = place.element.getBoundingClientRect().top - viewTop() - place.offset;
                const pane = scroller();

                if (Math.abs(shift) > 1) {
                    if (pane) {
                        pane.scrollTop += shift / uiZoom();
                    } else {
                        window.scrollBy(0, shift);
                    }
                }
            }

            remember();
        }

        // Scroll events don't bubble, so listen in the capture phase to hear the lesson pane as well as the page.
        document.addEventListener("scroll", onScroll, { capture: true, passive: true });
        window.addEventListener("resize", onResize);

        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("scroll", onScroll, { capture: true });
            window.removeEventListener("resize", onResize);
        };
    }, [pageRef]);
}
