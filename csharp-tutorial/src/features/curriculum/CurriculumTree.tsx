import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CurriculumModule } from "../../types/curriculum";
import { lessonSelected } from "./curriculumSlice";
import { LevelLabel } from "./LevelLabel";
import { useState } from "react";

interface Props {
    modules: CurriculumModule[];
}

export function CurriculumTree({ modules }: Props) {
    const dispatch = useAppDispatch();
    const selectedLessonId = useAppSelector((state) => state.curriculum.selectedLessonId);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});

    function toggle(moduleId: string) {
        setExpanded((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
    }

    return (
        <nav className="curriculum-tree" aria-label="Curriculum">
            <ol>
                {modules.map((module) => (
                    <li key={module.id}>
                        <details open={Boolean(expanded[module.id])}>
                            <summary
                                onClick={(e) => {
                                    e.preventDefault();
                                    toggle(module.id);
                                }}
                            >
                                <LevelLabel id={module.id} /> {module.title}
                                {module.contentFile === null && <span className="badge">soon</span>}
                            </summary>
                            <ol>
                                {module.lessons.map((lesson) => (
                                    <li key={lesson.id}>
                                        <button
                                            type="button"
                                            className={lesson.id === selectedLessonId ? "active" : undefined}
                                            onClick={() => dispatch(lessonSelected(lesson.id))}
                                        >
                                            <LevelLabel id={lesson.id} /> {lesson.title}
                                        </button>
                                    </li>
                                ))}
                            </ol>
                        </details>
                    </li>
                ))}
            </ol>
        </nav>
    );
}
