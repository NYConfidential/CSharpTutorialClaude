import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { QuizFile } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { quizOpened } from "../curriculum/curriculumSlice";
import { QuizRunner } from "./QuizRunner";
import { formatScore } from "./scoring";
import { Sources } from "./Sources";
import { useEffect, useRef } from "react";

interface Props {
    module: CurriculumModule;
    data: QuizFile;
}

/** The module's quizzes: a list to pick from, and the picked quiz in place of the list. */
export function QuizzesPage({ module, data }: Props) {
    const best = useAppSelector((state) => state.progress.quizBest);
    const dispatch = useAppDispatch();
    const restoring = useAppSelector((state) => state.curriculum.restore !== null);
    // Read when the list comes back, without a later navigation running the focus again.
    const restoringRef = useRef(restoring);
    const listRef = useRef<HTMLDivElement>(null);
    const lastOpened = useRef<string | null>(null);

    // Starting a quiz is a place of its own ("13-quiz-2"), so Back returns to the list. A deep link to a question opens
    // the quiz that holds it.
    const openQuiz = useAppSelector((state) => {
        const id = state.curriculum.selectedNodeId;
        return data.quizzes.find((quiz) => quiz.id === id || quiz.questions.some((q) => q.id === id));
    });

    useEffect(() => {
        restoringRef.current = restoring;
    }, [restoring]);

    // Back on the list, put focus on the quiz the reader just left, so keyboard users keep their place. The page scrolls
    // to its top first, or to where the reader was for Back, so bring the quiz into view after that, unless it is Back.
    useEffect(() => {
        if (openQuiz) {
            lastOpened.current = openQuiz.id;
            return;
        }

        const button = lastOpened.current
            ? listRef.current?.querySelector<HTMLElement>(`[data-quiz="${lastOpened.current}"] .button`)
            : null;

        if (!button) {
            return;
        }

        button.focus({ preventScroll: true });

        if (!restoringRef.current) {
            const frame = requestAnimationFrame(() => button.scrollIntoView({ block: "nearest" }));
            return () => cancelAnimationFrame(frame);
        }
    }, [openQuiz]);

    function open(id: string | null) {
        dispatch(quizOpened({ moduleId: module.id, quizId: id }));
    }

    const taken = data.quizzes.filter((q) => best[q.id]).length;

    return (
        <Tag name="QuizzesPage">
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
                                    <Tag key={quiz.id} name="QuizCard">
                                        <li className="quiz-card" data-quiz={quiz.id}>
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
                                            <Tag name="StartButton">
                                                <button type="button" className="button primary" onClick={() => open(quiz.id)}>
                                                    {score ? "Retake" : "Start"}
                                                    <span className="visually-hidden"> quiz {i + 1}</span>
                                                </button>
                                            </Tag>
                                        </li>
                                    </Tag>
                                );
                            })}
                        </ol>
                        <Sources sources={data.sources} />
                    </>
                )}
            </div>
        </Tag>
    );
}
