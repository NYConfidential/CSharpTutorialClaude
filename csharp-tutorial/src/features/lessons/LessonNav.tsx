import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CurriculumLesson, CurriculumModule } from "../../types/curriculum";
import { lessonSelected, type SelectedLesson } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { leaveMenuStep } from "../navigation/history";

interface Props {
    current: SelectedLesson;
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

/**
 * The buttons at the end of a lesson page: the previous lesson on the left and the next on the right, across module
 * boundaries, where the button names the module too. Quizzes and Interview Questions pages are left out.
 */
export function LessonNav({ current, onPick }: Props) {
    const dispatch = useAppDispatch();
    const modules = useAppSelector((state) => state.curriculum.data?.modules ?? []);
    const lessons = modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
    const index = lessons.findIndex((item) => item.lesson.id === current.lesson.id);

    function renderButton(side: "previous" | "next", target: { module: CurriculumModule; lesson: CurriculumLesson }) {
        const { module, lesson } = target;

        return (
            <button
                type="button"
                className={`lesson-nav-button lesson-nav-${side}`}
                onClick={() => {
                    // The same steps as picking the lesson in the menu, so Back behaves the same way.
                    leaveMenuStep(lesson.id);
                    dispatch(lessonSelected(lesson.id));
                    onPick();
                }}
            >
                <span className="lesson-nav-direction">{side === "previous" ? "‹ Previous" : "Next ›"}</span>
                {module.id !== current.module.id && (
                    <span className="lesson-nav-line">
                        <LevelLabel id={module.id} />
                        <span>{module.title}</span>
                    </span>
                )}
                <span className="lesson-nav-line lesson-nav-title">
                    <LevelLabel id={lesson.id} />
                    <span>{lesson.title}</span>
                </span>
            </button>
        );
    }

    if (index === -1) {
        return null;
    }

    return (
        <nav className="lesson-nav" aria-label="Previous and next lesson">
            {index > 0 && renderButton("previous", lessons[index - 1])}
            {index < lessons.length - 1 && renderButton("next", lessons[index + 1])}
        </nav>
    );
}
