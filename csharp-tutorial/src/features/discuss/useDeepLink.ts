import { useAppDispatch } from "../../app/hooks";
import { anchorSelected, assessmentAnchorSelected } from "../curriculum/curriculumSlice";
import { parseDeepLink } from "./deepLinks";
import { useEffect } from "react";

/**
 * Opens the example or question a deep link points to, both when the app loads from such a link and when the hash
 * changes while it runs. The hash is then removed, so later picks in the contents menu don't leave a stale link behind.
 */
export function useDeepLink() {
    const dispatch = useAppDispatch();

    useEffect(() => {
        function follow() {
            const target = parseDeepLink(window.location.hash);

            if (target) {
                if (target.page === "lesson") {
                    dispatch(anchorSelected({ anchorId: target.anchorId, nodeId: target.nodeId }));
                } else {
                    dispatch(
                        assessmentAnchorSelected({ moduleId: target.moduleId, kind: target.kind, anchorId: target.anchorId }),
                    );
                }

                const { pathname, search } = window.location;
                window.history.replaceState(window.history.state, "", `${pathname}${search}`);
            }
        }

        follow();
        window.addEventListener("hashchange", follow);
        return () => window.removeEventListener("hashchange", follow);
    }, [dispatch]);
}
