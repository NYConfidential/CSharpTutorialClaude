import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { tutorial } from "../../app/tutorials";
import type { AssessmentQuestion, Quiz } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { assessmentAnchorPath, deepLinkUrl } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { buildAssessmentQuestionPrompt, DISCUSS_MODES, type DiscussMode, UNSCORED_QUESTION_MODES } from "../discuss/prompts";
import { CodePanel } from "../lessons/CodePanel";
import { readVisitData, writeVisitData } from "../navigation/history";
import { quizAttempted, type QuizScore } from "../progress/progressSlice";
import { CoveredTag } from "./CoveredTag";
import { assessmentPromptContext } from "./promptContext";
import { isAbout } from "./related";
import { RelatedLinks } from "./RelatedLinks";
import { formatScore, isAnsweredCorrectly, percent } from "./scoring";
import { useEffect, useRef, useState } from "react";

interface Props {
    module: CurriculumModule;
    quiz: Quiz;
    /** The quiz's place in the module's list; a topic's quiz has none. */
    number?: number;
    /** Goes back to the module's list of quizzes; a topic's quiz, on the topic's page, has no list. */
    onBack?: () => void;
    /** Set for a topic's own quiz. */
    topicId?: string;
    /** Set while Back or Forward is putting the page back, so a topic's quiz doesn't move it. */
    restoring?: boolean;
}

interface Result {
    score: QuizScore;
    /** The best score before this attempt, to tell the reader when they beat it. */
    previousBest: QuizScore | undefined;
}

const KIND_HINTS: Record<AssessmentQuestion["kind"], string> = {
    single: "Pick one.",
    multiple: "Pick every answer that applies.",
    trueFalse: "True or false?",
    output: "Pick the exact output.",
    bug: "Pick what is wrong.",
};

const KIND_NAMES: Record<AssessmentQuestion["kind"], string> = {
    single: "Multiple choice",
    multiple: "Choose all that apply",
    trueFalse: "True or false",
    output: "Predict the output",
    bug: "Spot the bug",
};

interface Draft {
    answers: Record<string, number[]>;
    result: Result | null;
}

/**
 * One quiz: answer every question, submit, then see the score, each question's feedback, and retry.
 *
 * The answers so far are kept with this visit in the browser's history, so Back to the list (or a "Review" link) and
 * then Forward finds the quiz as the reader left it. Starting the quiz again from the list starts it afresh.
 */
export function QuizRunner({ module, quiz, number, onBack, topicId, restoring }: Props) {
    const dispatch = useAppDispatch();
    const best = useAppSelector((state) => state.progress.quizBest[quiz.id]);
    const draftKey = `quiz:${quiz.id}`;
    const [draft] = useState(() => readVisitData<Draft>(draftKey));
    const [answers, setAnswers] = useState<Record<string, number[]>>(draft?.answers ?? {});
    const [result, setResult] = useState<Result | null>(draft?.result ?? null);
    const summaryRef = useRef<HTMLDivElement>(null);
    const topRef = useRef<HTMLParagraphElement>(null);
    const shownResult = useRef(result);
    const answered = quiz.questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;

    // After submitting, show the score; after a retry, go back to the first question. Focus follows so screen readers
    // announce the change.
    useEffect(() => {
        // A topic's quiz is part of a page, so it only moves the page when the reader submits or retries.
        if (topicId && (shownResult.current === result || restoring)) {
            return;
        }

        shownResult.current = result;
        const target = result ? summaryRef.current : topRef.current;
        target?.scrollIntoView({ block: "start" });
        target?.focus({ preventScroll: true });
    }, [result, topicId, restoring]);

    useEffect(() => {
        writeVisitData(draftKey, { answers, result } satisfies Draft);
    }, [draftKey, answers, result]);

    function choose(question: AssessmentQuestion, index: number) {
        setAnswers((current) => {
            const chosen = current[question.id] ?? [];

            if (question.kind !== "multiple") {
                return { ...current, [question.id]: [index] };
            }

            const next = chosen.includes(index) ? chosen.filter((i) => i !== index) : [...chosen, index].sort();
            return { ...current, [question.id]: next };
        });
    }

    function submit() {
        const correct = quiz.questions.filter((q) => isAnsweredCorrectly(q, answers[q.id])).length;
        const score = { correct, total: quiz.questions.length };

        setResult({ score, previousBest: best });
        dispatch(quizAttempted({ quizId: quiz.id, score }));
    }

    function retry() {
        setAnswers({});
        setResult(null);
    }

    const newBest =
        result !== null &&
        (!result.previousBest || percent(result.score) > percent(result.previousBest)) &&
        result.score.correct > 0;

    return (
        <div className="quiz-runner">
            {onBack ? (
                <>
                    <div className="quiz-runner-bar">
                        <button type="button" className="button" onClick={onBack}>
                            ← All quizzes
                        </button>
                        {best && <span className="muted">Best: {formatScore(best)}</span>}
                    </div>
                    <h3 className="quiz-runner-title">
                        <span className="quiz-number">Quiz {number}</span> {quiz.title}
                    </h3>
                    <p className="muted" ref={topRef} tabIndex={-1}>
                        {quiz.description}
                    </p>
                </>
            ) : (
                <p className="muted" ref={topRef} tabIndex={-1}>
                    {quiz.description}
                    {best && ` Best: ${formatScore(best)}.`}
                </p>
            )}

            {result && (
                <div className="quiz-summary" ref={summaryRef} tabIndex={-1} role="status">
                    <p className="quiz-summary-score">
                        <strong>
                            {result.score.correct} of {result.score.total} correct
                        </strong>{" "}
                        ({percent(result.score)}%){newBest && <span className="quiz-summary-best"> New best score</span>}
                    </p>
                    <p className="muted">
                        Each question below shows the right answer and why. Wrong answers link to the part of the module to
                        review.
                    </p>
                    <div className="quiz-actions">
                        <button type="button" className="button primary" onClick={retry}>
                            Retry quiz
                        </button>
                        {onBack && (
                            <button type="button" className="button" onClick={onBack}>
                                All quizzes
                            </button>
                        )}
                    </div>
                </div>
            )}

            <ol className="quiz-questions">
                {quiz.questions.map((question, qi) => (
                    <QuestionView
                        key={question.id}
                        module={module}
                        quiz={quiz}
                        quizNumber={number}
                        topicId={topicId}
                        question={question}
                        number={qi + 1}
                        chosen={answers[question.id] ?? []}
                        submitted={result !== null}
                        onChoose={(index) => choose(question, index)}
                    />
                ))}
            </ol>

            <div className="quiz-actions quiz-actions-end">
                {result ? (
                    <>
                        <button type="button" className="button primary" onClick={retry}>
                            Retry quiz
                        </button>
                        {onBack && (
                            <button type="button" className="button" onClick={onBack}>
                                All quizzes
                            </button>
                        )}
                    </>
                ) : (
                    <>
                        <button type="button" className="button primary" onClick={submit}>
                            Submit answers
                        </button>
                        <span className="muted" aria-live="polite">
                            {answered} of {quiz.questions.length} answered
                            {answered < quiz.questions.length && " · unanswered questions count as wrong"}
                        </span>
                    </>
                )}
            </div>
        </div>
    );
}

interface QuestionProps {
    module: CurriculumModule;
    quiz: Quiz;
    quizNumber?: number;
    topicId?: string;
    question: AssessmentQuestion;
    number: number;
    chosen: number[];
    submitted: boolean;
    onChoose: (index: number) => void;
}

function QuestionView({ module, quiz, quizNumber, topicId, question, number, chosen, submitted, onChoose }: QuestionProps) {
    const content = useAppSelector((state) => state.lessons.byModuleId[module.id]?.content ?? null);
    const from = useAppSelector((state) => state.curriculum.practiceFrom);
    const marked = topicId !== undefined && from !== null && isAbout(question.relatedIds, from);
    const right = isAnsweredCorrectly(question, chosen);
    const inputType = question.kind === "multiple" ? "checkbox" : "radio";

    function buildPrompt(mode: DiscussMode) {
        const context = assessmentPromptContext(
            module,
            "quizzes",
            content,
            quizNumber ? `Quiz ${quizNumber}: ${quiz.title}` : quiz.title,
            question.relatedIds,
            topicId,
        );

        return buildAssessmentQuestionPrompt(
            mode,
            question,
            quizNumber ? `quiz ${quizNumber}, question ${number}` : `question ${number}`,
            { ...context, returnUrl: deepLinkUrl(assessmentAnchorPath(topicId ?? module.id, "quizzes", question.id)) },
            submitted,
        );
    }

    return (
        <li className={`quiz-question${marked ? " from-part" : ""}`} id={question.id}>
            {topicId && (
                <div className="question-head">
                    <CoveredTag id={question.relatedIds[0]} questionId={question.id} />
                    <span className="kind-chip">{KIND_NAMES[question.kind]}</span>
                </div>
            )}
            <fieldset className="quiz">
                <legend>
                    <span className="quiz-question-number">{number}.</span> {question.prompt}
                </legend>
                <p className="quiz-hint muted">{KIND_HINTS[question.kind]}</p>
                {question.code && (
                    <CodePanel
                        label="Code"
                        example={{ title: "", language: question.language ?? tutorial.codeLanguage, code: question.code }}
                    />
                )}
                <div className="quiz-options">
                    {question.options.map((option, i) => {
                        const isChosen = chosen.includes(i);
                        const isRight = question.correct.includes(i);
                        let state = "";
                        let tag = "";

                        if (submitted) {
                            if (isChosen && isRight) {
                                state = "is-correct";
                                tag = "Your answer · correct";
                            } else if (isChosen) {
                                state = "is-incorrect";
                                tag = "Your answer · wrong";
                            } else if (isRight) {
                                state = "is-missed";
                                tag = "Correct answer";
                            }
                        }

                        return (
                            <label key={option} className={`choice quiz-option ${state}`.trim()}>
                                <input
                                    type={inputType}
                                    name={question.id}
                                    checked={isChosen}
                                    disabled={submitted}
                                    onChange={() => onChoose(i)}
                                />
                                <span className={question.kind === "output" ? "quiz-option-text stacked" : "quiz-option-text"}>
                                    <span className={question.kind === "output" ? "quiz-option-code" : undefined}>{option}</span>
                                    {tag && <span className="quiz-option-tag">{tag}</span>}
                                </span>
                            </label>
                        );
                    })}
                </div>
                <div className="quiz-discuss">
                    <DiscussWithClaude
                        kind="question"
                        subject={`Question ${number}`}
                        modes={submitted ? DISCUSS_MODES : UNSCORED_QUESTION_MODES}
                        build={buildPrompt}
                    />
                </div>
                {submitted && (
                    <div className={`quiz-feedback ${right ? "correct" : "incorrect"}`}>
                        <div className="quiz-feedback-text">
                            <p>
                                <strong>{right ? "Correct." : chosen.length === 0 ? "Not answered." : "Not quite."}</strong>{" "}
                                <span className="explanation">{question.explanation}</span>
                            </p>
                            {!right && !topicId && <RelatedLinks module={module} ids={question.relatedIds} />}
                        </div>
                    </div>
                )}
            </fieldset>
        </li>
    );
}
