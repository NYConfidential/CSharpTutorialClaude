import { useAppDispatch } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { useHasTopicPractice } from "../assessments/hasTopicPractice";
import { menuRevealRequested, nodeSelected } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { leaveMenuStep } from "../navigation/history";

/**
 * At the end of a subsection, one for each level above and its own: back up to that heading. A lesson's heading is on
 * its overview page, so that one goes there. A module has no page, so its badge shows it in the contents menu.
 */
export function BackToTop({ id, onPick }: { id: string; onPick: () => void }) {
    const dispatch = useAppDispatch();

    if (!useHasTopicPractice(id)) {
        return null;
    }

    // A subsection's two numbers need their prefix here, to read as one of the row.
    const label = id.split(".").length === 5 ? `Ss${levelLabel(id)}` : levelLabel(id);

    return (
        <Tag name="BackToTop">
            <button
                type="button"
                className="to-top level-label level-link"
                data-level={id.split(".").length}
                aria-label={`Back to ${label}`}
                onClick={(event) => {
                    if (id.split(".").length === 1) {
                        dispatch(menuRevealRequested(id));
                        return;
                    }

                    if (id.split(".").length === 2) {
                        // The same steps as picking the lesson in the menu, so Back behaves the same way.
                        leaveMenuStep(id);
                        dispatch(nodeSelected(id));
                        onPick();
                        return;
                    }

                    // A topic has no element of its own: its heading is at the top of the page.
                    const part = document.getElementById(id) ?? event.currentTarget.closest(".lesson-page");
                    part?.scrollIntoView({ block: "start" });
                }}
            >
                <span aria-hidden="true">↑</span>
                {label}
            </button>
        </Tag>
    );
}
