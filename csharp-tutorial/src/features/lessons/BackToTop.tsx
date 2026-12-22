import { useHasTopicPractice } from "../assessments/hasTopicPractice";
import { levelLabel } from "../curriculum/levelLabels";

/** At the end of a topic, section or subsection: back up to its heading. */
export function BackToTop({ id }: { id: string }) {
    if (!useHasTopicPractice(id)) {
        return null;
    }

    return (
        <button
            type="button"
            className="to-top"
            onClick={(event) => {
                // A topic has no element of its own: its heading is at the top of the page.
                const part = document.getElementById(id) ?? event.currentTarget.closest(".lesson-page");
                part?.scrollIntoView({ block: "start" });
            }}
        >
            <span aria-hidden="true">↑</span> Back to {levelLabel(id)}
        </button>
    );
}
