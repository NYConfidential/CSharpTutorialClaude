import { useEffect, useRef } from "react";

/**
 * Keeps the height of a subsection's sticky header in its --head-height, so that a jump to something inside the
 * subsection, such as a link to an example, stops below the header rather than under it. A long title wraps, so the
 * height depends on the title, the width and the text size.
 */
export function useHeaderHeight() {
    const ref = useRef<HTMLElement>(null);
    const headerRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const part = ref.current;
        const header = headerRef.current;

        if (!part || !header) {
            return;
        }

        const observer = new ResizeObserver(() => part.style.setProperty("--head-height", `${header.offsetHeight}px`));
        observer.observe(header);

        return () => observer.disconnect();
    }, []);

    return { ref, headerRef };
}
