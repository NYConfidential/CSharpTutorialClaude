import { uiZoom } from "../settings/uiZoom";
import { type RefObject, useEffect, useRef } from "react";

/**
 * Marks a subsection's header with data-stuck while it is stuck, which cuts a long title to two lines (App.css). The
 * margin under the header grows by the height that saves, so the text under it doesn't move. A title of one or two lines
 * leaves the header as it was.
 */
export function useStuckTitle(headerRef: RefObject<HTMLElement | null>) {
    const titleRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const header = headerRef.current;
        const title = titleRef.current;
        const part = header?.parentElement;

        if (!header || !title || !part) {
            return;
        }

        let measured = "";

        function update() {
            // At rest the header is this far down its subsection; stuck, it is further down.
            const style = getComputedStyle(part!);
            const rest = parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop);
            const stuck = header!.getBoundingClientRect().top - part!.getBoundingClientRect().top > rest * uiZoom() + 1;
            const state = `${stuck} ${title!.clientWidth} ${title!.scrollHeight}`;

            if (state === measured) {
                return;
            }

            measured = state;
            delete header!.dataset.stuck;
            header!.style.marginBottom = "";

            if (!stuck) {
                return;
            }

            const full = header!.offsetHeight;
            header!.dataset.stuck = "";
            const saved = full - header!.offsetHeight;

            if (saved > 0) {
                header!.style.marginBottom = `${parseFloat(getComputedStyle(header!).marginBottom) + saved}px`;
            }
        }

        // The title is also watched for a change of width or text size, as when Listen adds its Pause button.
        const observer = new ResizeObserver(update);
        observer.observe(title);
        document.addEventListener("scroll", update, { capture: true, passive: true });

        return () => {
            observer.disconnect();
            document.removeEventListener("scroll", update, { capture: true });
        };
    }, [headerRef]);

    return titleRef;
}
