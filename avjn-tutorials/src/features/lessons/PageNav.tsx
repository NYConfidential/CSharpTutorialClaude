import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { listPages, type Page } from "../curriculum/pages";
import { leaveMenuStep } from "../navigation/history";

// Loaded apart from the first screen's styles, which are at their limit.
void import("./pageNav.css");

interface Props {
    current: Page;
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

/**
 * The button at the end of a page that goes to the next one, in the order lesson overview, its topics, the next
 * lesson's overview, across module boundaries. When it leaves the module or, for a topic, the lesson, it names it too.
 * A module's Quizzes and Interview Questions pages are left out.
 */
export function PageNav({ current, onPick }: Props) {
    const dispatch = useAppDispatch();
    const modules = useAppSelector((state) => state.curriculum.data?.modules ?? []);
    const pages = listPages(modules);
    const index = pages.findIndex((page) => page.id === current.id);
    const next = index === -1 ? undefined : pages[index + 1];

    if (!next) {
        return null;
    }

    const { id, title, module, lesson, topic } = next;

    return (
        <Tag name="PageNav">
            <nav className="lesson-nav" aria-label="Next page">
                <Tag name="NextButton">
                    <button
                        type="button"
                        className="lesson-nav-button lesson-nav-next"
                        onClick={() => {
                            // The same steps as picking the page in the menu, so Back behaves the same way.
                            leaveMenuStep(id);
                            dispatch(nodeSelected(id));
                            onPick();
                        }}
                    >
                        {module.id !== current.module.id && (
                            <span className="lesson-nav-line">
                                <LevelLabel id={module.id} />
                                <span>{breakable(module.title)}</span>
                            </span>
                        )}
                        {topic && lesson.id !== current.lesson.id && (
                            <span className="lesson-nav-line">
                                <LevelLabel id={lesson.id} />
                                <span>{breakable(lesson.title)}</span>
                            </span>
                        )}
                        <span className="lesson-nav-line lesson-nav-title">
                            <LevelLabel id={id} />
                            <span>{breakable(title)}</span>
                        </span>
                    </button>
                </Tag>
            </nav>
        </Tag>
    );
}
