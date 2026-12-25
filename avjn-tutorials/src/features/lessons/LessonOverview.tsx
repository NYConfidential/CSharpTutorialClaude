import { useAppDispatch } from "../../app/hooks";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
import type { CurriculumLesson, CurriculumModule } from "../../types/curriculum";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { leaveMenuStep } from "../navigation/history";
import { RefText } from "../refs/RefText";

// Loaded apart from the first screen's styles, which are at their limit.
void import("./overview.css");

interface CardsProps {
    /** What the cards open: a module's lessons, or a lesson's topics. */
    items: { id: string; title: string }[];
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

/** A card to each item. Its title opens the item's page; its badge shows the item in the contents menu. */
function Cards({ items, onPick }: CardsProps) {
    const dispatch = useAppDispatch();

    function open(id: string) {
        leaveMenuStep(id);
        dispatch(nodeSelected(id));
        onPick();
    }

    return (
        <ul className="topic-list">
            {items.map((item) => (
                <li key={item.id}>
                    <div className="topic-link">
                        <LevelLabel id={item.id} reveal />
                        <Tag name="TopicLink">
                            <button type="button" className="topic-open" onClick={() => open(item.id)}>
                                {breakable(item.title)}
                            </button>
                        </Tag>
                    </div>
                </li>
            ))}
        </ul>
    );
}

interface Props {
    lesson: CurriculumLesson;
    goal?: string;
    onPick: () => void;
}

/** A lesson's own page: its goal and the list of its topics. */
export function LessonOverview({ lesson, goal, onPick }: Props) {
    return (
        <Tag name="LessonOverview">
            <div className="lesson-overview">
                {goal && (
                    <p className="lesson-goal">
                        <RefText text={goal} />
                    </p>
                )}
                <h3>Topics</h3>
                <Cards items={lesson.topics} onPick={onPick} />
            </div>
        </Tag>
    );
}

/** A module's own page: the list of its lessons. */
export function ModuleOverview({ module, onPick }: { module: CurriculumModule; onPick: () => void }) {
    return (
        <Tag name="ModuleOverview">
            <div className="lesson-overview">
                <h3>Lessons</h3>
                <Cards items={module.lessons} onPick={onPick} />
            </div>
        </Tag>
    );
}
