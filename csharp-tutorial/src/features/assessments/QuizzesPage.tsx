import { useAppSelector } from "../../app/hooks";
import type { QuizFile } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { QuizRunner } from "./QuizRunner";
import { formatScore } from "./scoring";
import { Sources } from "./Sources";
import { useEffect, useRef, useState } from "react";

interface Props {
    module: CurriculumModule;
    data: QuizFile;
}

/** The module's quizzes: a list to pick from, and the picked quiz in place of the list. */
export function QuizzesPage({ module, data }: Props) {
    const best = useAppSelector((state) => state.progress.quizBest);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [openQuizId, setOpenQuizId] = useState<string | null>(null);
    // The navigation the reader last opened or left a quiz in; until they do, a deep link decides what shows.
    const [openedAt, setOpenedAt] = useState(-1);
    const listRef = useRef<HTMLDivElement>(null);
    const lastOpened = useRef<string | null>(null);

    // A deep link to a question opens the quiz that holds it.
    const linkedQuiz = useAppSelector((state) => {
        const anchorId = state.curriculum.selectedNodeId;
        return data.quizzes.find((quiz) => quiz.questions.some((q) => q.id === anchorId));
    });

    // A new pick of "Quizzes" in the menu goes back to the list.
    const openQuiz = openedAt === navigationCount ? data.quizzes.find((q) => q.id === openQuizId) : linkedQuiz;

    // Back on the list, put focus on the quiz the reader just left, so keyboard users keep their place.
    useEffect(() => {
        if (!openQuiz && lastOpened.current) {
            listRef.current?.querySelector<HTMLElement>(`[data-quiz="${lastOpened.current}"] .button`)?.focus();
        }
    }, [openQuiz]);

    function open(id: string | null) {
        if (id) {
            lastOpened.current = id;
        }

        setOpenQuizId(id);
        setOpenedAt(navigationCount);
        listRef.current?.closest("main")?.scrollTo({ top: 0 });
        window.scrollTo({ top: 0 });
    }

    const taken = data.quizzes.filter((q) => best[q.id]).length;

    return (
        <div ref={listRef}>
            {openQuiz ? (
                <QuizRunner
                    key={openQuiz.id}
                    module={module}
                    quiz={openQuiz}
                    number={data.quizzes.indexOf(openQuiz) + 1}
                    onBack={() => open(null)}
                />
            ) : (
                <>
                    <p className="muted">
                        {data.quizzes.length} quizzes · {taken} taken
                    </p>
                    <ol className="quiz-list">
                        {data.quizzes.map((quiz, i) => {
                            const score = best[quiz.id];
                            return (
                                <li key={quiz.id} className="quiz-card" data-quiz={quiz.id}>
                                    <div className="quiz-card-text">
                                        <h3>
                                            <span className="quiz-number">Quiz {i + 1}</span> {quiz.title}
                                        </h3>
                                        <p>{quiz.description}</p>
                                        <p className="quiz-card-meta muted">
                                            {quiz.questions.length} questions ·{" "}
                                            {score ? (
                                                <span className="quiz-best">Best: {formatScore(score)}</span>
                                            ) : (
                                                "Not taken yet"
                                            )}
                                        </p>
                                    </div>
                                    <button type="button" className="button primary" onClick={() => open(quiz.id)}>
                                        {score ? "Retake" : "Start"}
                                        <span className="visually-hidden"> quiz {i + 1}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                    <Sources sources={data.sources} />
                </>
            )}
        </div>
    );
}
