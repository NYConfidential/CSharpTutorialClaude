import { useAppSelector } from "../../app/hooks";
import { BackBadge } from "../../components/BackBadge";
import { Tag } from "../../components/Tag";
import { NO_BACK_STEPS, readVisitData, returnToSpot } from "../navigation/history";
import { useEffect } from "react";

/**
 * The way back from a followed reference: a "← Ss3" badge stays in the corner of the page it led to. It goes Back in the
 * browser's history, so the browser's own Back does the same, and either way the reader lands on the link they tapped.
 */
export function RefBack() {
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const restore = useAppSelector((state) => state.curriculum.restore);
    const label = readVisitData<string>("refBack");

    useEffect(() => returnToSpot(), [navigationCount, restore]);

    // It goes Back in the history, which has no steps during the temporary test.
    if (!label || NO_BACK_STEPS) {
        return null;
    }

    return (
        <Tag name="RefBack">
            <BackBadge to={label} className="ref-back" onClick={() => window.history.back()} />
        </Tag>
    );
}
