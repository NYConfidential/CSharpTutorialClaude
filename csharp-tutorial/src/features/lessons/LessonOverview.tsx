import { useAppDispatch } from "../../app/hooks";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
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

/** A lesson's own page: its goal and the list of its topics. */
export function LessonOverview({ lesson, goal, onPick }: Props) {
    const dispatch = useAppDispatch();

    function open(id: string) {
        leaveMenuStep(id);
        dispatch(nodeSelected(id));
        onPick();
    }

    return (
        <Tag name="LessonOverview">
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
                            <Tag name="TopicLink">
                                <button type="button" className="topic-link" onClick={() => open(topic.id)}>
                                    <LevelLabel id={topic.id} />
                                    <span>{breakable(topic.title)}</span>
                                </button>
                            </Tag>
                        </li>
                    ))}
                </ul>
            </div>
        </Tag>
    );
}
