import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { boxShown } from "../progress/progressSlice";
import { useState } from "react";

/** A box that can be shown or hidden: an example or an exercise. */
export interface ShowBox {
    /** What the reader's choice is saved under. */
    id: string;
    kind: "example" | "exercise";
}

/**
 * Whether a box is shown: as the reader last ticked it, or else as Options > Application says. A box that a link in the
 * address bar points at opens shown.
 */
export function useShowBox(box: ShowBox | undefined, anchorId: string | undefined) {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.fontSettings.current);
    const choice = useAppSelector((state) => (box ? state.progress.showChoices[box.id] : undefined));
    const [linked, setLinked] = useState(() => anchorId !== undefined && window.location.hash === `#/${anchorId}`);

    const showAll = box?.kind === "exercise" ? settings.showExercises : settings.showExamples;
    const revision = box?.kind === "exercise" ? settings.exercisesRevision : settings.examplesRevision;
    const shown = !box || linked || (choice?.revision === revision ? choice.show : showAll);

    function setShown(show: boolean) {
        setLinked(false);
        if (box) {
            dispatch(boxShown({ id: box.id, show, revision }));
        }
    }

    return [shown, setShown] as const;
}
