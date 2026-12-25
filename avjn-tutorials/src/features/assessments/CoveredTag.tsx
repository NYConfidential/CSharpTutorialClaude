import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { nodeSelected, practiceSpotSet } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { findNode } from "../lessons/lessonsSlice";

/** The section or subsection a topic's question is about, above the question: tapping it goes back there to read. */
export function CoveredTag({ id, questionId }: { id: string; questionId: string }) {
    const dispatch = useAppDispatch();
    const content = useAppSelector((state) => state.lessons.byModuleId[id.split(".")[0]]?.content ?? null);

    return (
        <Tag name="CoveredTag">
            <button
                type="button"
                className="covered-link"
                onClick={() => {
                    dispatch(practiceSpotSet(questionId));
                    dispatch(nodeSelected(id));
                }}
            >
                <span aria-hidden="true">←</span>
                <LevelLabel id={id} />
                <span>{(content && findNode(content, id)?.title) ?? id}</span>
            </button>
        </Tag>
    );
}
