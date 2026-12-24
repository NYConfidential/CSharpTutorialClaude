import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { QuizQuestion } from "../../types/lesson";
import { deepLinkUrl, quizAnchorId } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { buildQuestionPrompt } from "../discuss/prompts";
import { RefText } from "../refs/RefText";
import { answerCleared, answerSelected } from "./quizSlice";

interface Props {
    questions: QuizQuestion[];
    /** Level path and titles of the subsection, for "Discuss with Claude". */
    promptContext: { path: string; trail: string[] };
}

export function Quiz({ questions, promptContext }: Props) {
    const dispatch = useAppDispatch();
    const answers = useAppSelector((state) => state.quiz.answers);

    return (
        <Tag name="Quiz">
            <section className="quiz">
                <h5>Quiz</h5>
                {questions.map((q, number) => {
                    const chosen = answers[q.id];
                    const answered = chosen !== undefined;
                    const correct = chosen === q.answerIndex;

                    return (
                        <fieldset key={q.id} id={quizAnchorId(q.id)}>
                            <legend>{q.question}</legend>
                            <div className="quiz-options">
                                {q.options.map((option, i) => {
                                    const result = chosen === i ? (correct ? "is-correct" : "is-incorrect") : "";
                                    return (
                                        <label key={option} className={`choice quiz-option ${result}`.trim()}>
                                            <Tag name="Option">
                                                <input
                                                    type="radio"
                                                    name={q.id}
                                                    checked={chosen === i}
                                                    disabled={answered}
                                                    onChange={() =>
                                                        dispatch(answerSelected({ questionId: q.id, optionIndex: i }))
                                                    }
                                                />
                                            </Tag>
                                            <span>{option}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            <div className="quiz-discuss">
                                <DiscussWithClaude
                                    kind="question"
                                    subject={`Question ${number + 1}`}
                                    build={(mode) =>
                                        buildQuestionPrompt(mode, q, `Question ${number + 1}`, {
                                            ...promptContext,
                                            returnUrl: deepLinkUrl(quizAnchorId(q.id)),
                                        })
                                    }
                                />
                            </div>
                            {answered && (
                                <div className={`quiz-feedback ${correct ? "correct" : "incorrect"}`} role="status">
                                    <p className="quiz-feedback-text">
                                        <strong>{correct ? "Correct." : "Not quite."}</strong>{" "}
                                        {q.explanation && <RefText text={q.explanation} />}
                                    </p>
                                    <Tag name="TryAgainButton">
                                        <button type="button" className="button" onClick={() => dispatch(answerCleared(q.id))}>
                                            Try again
                                        </button>
                                    </Tag>
                                </div>
                            )}
                        </fieldset>
                    );
                })}
            </section>
        </Tag>
    );
}
