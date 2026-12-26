import { refreshForUpdate, shownNotice, subscribeToUpdate, updatePending } from "../app/updateCheck";
import { Tag } from "./Tag";
import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * The bar at the top that says a newer version is deployed, with a button that loads it and opens the update history,
 * and holds any further row, such as the failed tests' one. Its height is kept in
 * --update-bar-height, so that other sticky headings and every window stop below it. A modal window covers the page and
 * makes it untouchable, so each one shows its own copy of the bar.
 */
export function UpdateBar({ inDialog = false }: { inDialog?: boolean }) {
    const pending = useSyncExternalStore(subscribeToUpdate, updatePending);
    const notice = useSyncExternalStore(subscribeToUpdate, shownNotice);
    const shown = pending || notice !== null;
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const bar = ref.current;

        // A window's copy only shows the bar; the page's one measures it.
        if (!bar || inDialog) {
            return;
        }

        const root = document.documentElement;
        const observer = new ResizeObserver(() => root.style.setProperty("--update-bar-height", `${bar.offsetHeight}px`));
        observer.observe(bar);

        return () => {
            observer.disconnect();
            root.style.removeProperty("--update-bar-height");
        };
    }, [shown, inDialog]);

    if (!shown) {
        return null;
    }

    return (
        <Tag name="UpdateBar">
            <div className="update-bar" role="status" ref={ref}>
                {notice}
                {pending && (
                    <>
                        <span>Update pending</span>
                        <Tag name="RefreshButton">
                            <button type="button" className="button primary" onClick={refreshForUpdate}>
                                Refresh
                            </button>
                        </Tag>
                    </>
                )}
            </div>
        </Tag>
    );
}
