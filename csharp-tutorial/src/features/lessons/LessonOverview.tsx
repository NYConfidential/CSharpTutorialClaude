import { useAppDispatch } from "../../app/hooks";
import type { CurriculumLesson } from "../../types/curriculum";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { leaveMenuStep } from "../navigation/history";
import { RefText } from "../refs/RefText";

interface Props {
    lesson: CurriculumLesson;
    goal?: string;
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

/** A lesson's own page: its goal, the list of its topics, and a button that starts on the first. */
export function LessonOverview({ lesson, goal, onPick }: Props) {
    const dispatch = useAppDispatch();

    function open(id: string) {
        leaveMenuStep(id);
        dispatch(nodeSelected(id));
        onPick();
    }

    return (
        <div className="lesson-overview">
            {goal && (
                <p className="lesson-goal">
                    <RefText text={goal} />
                </p>
            )}
            <h3>Topics</h3>
            <ul className="topic-list">
                {lesson.topics.map((topic) => (
                    <li key={topic.id}>
                        <button type="button" className="topic-link" onClick={() => open(topic.id)}>
                            <LevelLabel id={topic.id} />
                            <span>{topic.title}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {lesson.topics.length > 0 && (
                <button type="button" className="button primary lesson-start" onClick={() => open(lesson.topics[0].id)}>
                    Start
                </button>
            )}
        </div>
    );
}
