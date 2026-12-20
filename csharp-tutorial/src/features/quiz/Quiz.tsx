import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { QuizQuestion } from "../../types/lesson";
import { answerCleared, answerSelected } from "./quizSlice";

interface Props {
    questions: QuizQuestion[];
}

export function Quiz({ questions }: Props) {
    const dispatch = useAppDispatch();
    const answers = useAppSelector((state) => state.quiz.answers);

    return (
        <section className="quiz">
            <h6>Quiz</h6>
            {questions.map((q) => {
                const chosen = answers[q.id];
                const answered = chosen !== undefined;

                return (
                    <fieldset key={q.id}>
                        <legend>{q.question}</legend>
                        {q.options.map((option, i) => (
                            <label key={option}>
                                <input
                                    type="radio"
                                    name={q.id}
                                    checked={chosen === i}
                                    disabled={answered}
                                    onChange={() => dispatch(answerSelected({ questionId: q.id, optionIndex: i }))}
                                />
                                {option}
                            </label>
                        ))}
                        {answered && (
                            <p className={chosen === q.answerIndex ? "correct" : "incorrect"}>
                                {chosen === q.answerIndex ? "Correct." : "Not quite."} {q.explanation}{" "}
                                <button type="button" onClick={() => dispatch(answerCleared(q.id))}>
                                    Try again
                                </button>
                            </p>
                        )}
                    </fieldset>
                );
            })}
        </section>
    );
}
