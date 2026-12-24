import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { listPages, type Page } from "../curriculum/pages";
import { leaveMenuStep } from "../navigation/history";

interface Props {
    current: Page;
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

/**
 * The buttons at the end of a page: the previous page on the left and the next on the right, in the order lesson
 * overview, its topics, the next lesson's overview, across module boundaries. A button that leaves the module or, for a
 * topic, the lesson names it too. A module's Quizzes and Interview Questions pages are left out.
 */
export function PageNav({ current, onPick }: Props) {
    const dispatch = useAppDispatch();
    const modules = useAppSelector((state) => state.curriculum.data?.modules ?? []);
    const pages = listPages(modules);
    const index = pages.findIndex((page) => page.id === current.id);

    function renderButton(side: "previous" | "next", { id, title, module, lesson, topic }: Page) {
        return (
            <Tag name={side === "previous" ? "PreviousButton" : "NextButton"}>
                <button
                    type="button"
                    className={`lesson-nav-button lesson-nav-${side}`}
                    onClick={() => {
                        // The same steps as picking the page in the menu, so Back behaves the same way.
                        leaveMenuStep(id);
                        dispatch(nodeSelected(id));
                        onPick();
                    }}
                >
                    <span className="lesson-nav-direction">{side === "previous" ? "‹ Previous" : "Next ›"}</span>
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
        );
    }

    if (index === -1) {
        return null;
    }

    return (
        <Tag name="PageNav">
            <nav className="lesson-nav" aria-label="Previous and next page">
                {index > 0 && renderButton("previous", pages[index - 1])}
                {index < pages.length - 1 && renderButton("next", pages[index + 1])}
            </nav>
        </Tag>
    );
}
