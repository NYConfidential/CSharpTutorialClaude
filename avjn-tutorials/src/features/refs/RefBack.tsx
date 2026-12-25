import "./refs.css";
import { useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { readVisitData, returnToSpot } from "../navigation/history";
import { useEffect } from "react";

/**
 * The way back from a followed reference: "Back to Ss3" stays in the corner of the page it led to. It goes Back in the
 * browser's history, so the browser's own Back does the same, and either way the reader lands on the link they tapped.
 */
export function RefBack() {
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const restore = useAppSelector((state) => state.curriculum.restore);
    const label = readVisitData<string>("refBack");

    useEffect(() => returnToSpot(), [navigationCount, restore]);

    if (!label) {
        return null;
    }

    return (
        <Tag name="RefBack">
            <button type="button" className="button primary ref-back" onClick={() => window.history.back()}>
                <span aria-hidden="true">↩</span> Back to {label}
            </button>
        </Tag>
    );
}
