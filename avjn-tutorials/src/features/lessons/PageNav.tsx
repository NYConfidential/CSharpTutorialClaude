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
 * The button at the end of a topic's page that goes to the next page, in the order module, lesson overview, its topics,
 * the next lesson's overview, then the next module. It names that page alone. A module's Quizzes and Interview Questions pages
 * are left out.
 */
export function PageNav({ current, onPick }: Props) {
    const dispatch = useAppDispatch();
    const modules = useAppSelector((state) => state.curriculum.data?.modules ?? []);
    const pages = listPages(modules);
    const index = pages.findIndex((page) => page.id === current.id);
    const next = index === -1 ? undefined : pages[index + 1];

    // A module's or lesson's page is a list to pick from, so it has no block.
    if (!current.topic || !next) {
        return null;
    }

    const { id, title, lesson, topic } = next;
    const level = topic ? "topic" : lesson ? "lesson" : "module";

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
                        <span className={`lesson-nav-line lesson-nav-title lesson-nav-${level}`}>
                            <LevelLabel id={id} />
                            <span>{breakable(title)}</span>
                        </span>
                    </button>
                </Tag>
            </nav>
        </Tag>
    );
}
