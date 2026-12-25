import { refreshForUpdate, subscribeToUpdate, updatePending } from "../app/updateCheck";
import { Tag } from "./Tag";
import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * The bar at the top that says a newer version is deployed, with a button that loads it and opens the update history. Its height is kept in
 * --update-bar-height, so that other sticky headings stop below it.
 */
export function UpdateBar() {
    const pending = useSyncExternalStore(subscribeToUpdate, updatePending);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const bar = ref.current;

        if (!bar) {
            return;
        }

        const root = document.documentElement;
        const observer = new ResizeObserver(() => root.style.setProperty("--update-bar-height", `${bar.offsetHeight}px`));
        observer.observe(bar);

        return () => {
            observer.disconnect();
            root.style.removeProperty("--update-bar-height");
        };
    }, [pending]);

    if (!pending) {
        return null;
    }

    return (
        <Tag name="UpdateBar">
            <div className="update-bar" role="status" ref={ref}>
                <span>Update pending</span>
                <Tag name="RefreshButton">
                    <button type="button" className="button primary" onClick={refreshForUpdate}>
                        Refresh
                    </button>
                </Tag>
            </div>
        </Tag>
    );
}
