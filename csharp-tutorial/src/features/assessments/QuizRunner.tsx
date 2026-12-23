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
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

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
    /** IDs of the questions already marked right or wrong. */
    checked: string[];
    result: Result | null;
}

/**
 * One quiz. A question with one right answer is marked as soon as an option is picked; "choose all that apply" has its
 * own Check answer button. A line at the top keeps the running score, and the best score is saved once every question
 * has been marked.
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
    const [checked, setChecked] = useState<string[]>(draft?.checked ?? []);
    const [result, setResult] = useState<Result | null>(draft?.result ?? null);
    const [attempt, setAttempt] = useState(0);
    const topRef = useRef<HTMLParagraphElement>(null);
    const shownAttempt = useRef(attempt);
    const total = quiz.questions.length;
    const correctSoFar = quiz.questions.filter((q) => checked.includes(q.id) && isAnsweredCorrectly(q, answers[q.id])).length;
    const started = Object.values(answers).some((chosen) => chosen.length > 0);

    // After "Try again", go back to the first question; focus follows so screen readers announce the change.
    useEffect(() => {
        // A topic's quiz is part of a page, so it only moves the page when the reader tries again.
        if (topicId && (shownAttempt.current === attempt || restoring)) {
            return;
        }

        shownAttempt.current = attempt;
        topRef.current?.scrollIntoView({ block: "start" });
        topRef.current?.focus({ preventScroll: true });
    }, [attempt, topicId, restoring]);

    useEffect(() => {
        writeVisitData(draftKey, { answers, checked, result } satisfies Draft);
    }, [draftKey, answers, checked, result]);

    /** Marks a question; marking the last one finishes the attempt. */
    function check(question: AssessmentQuestion, chosen: number[]) {
        const marked = [...checked, question.id];
        setChecked(marked);

        if (marked.length === total) {
            const all = { ...answers, [question.id]: chosen };
            const correct = quiz.questions.filter((q) => isAnsweredCorrectly(q, all[q.id])).length;
            const score = { correct, total };

            setResult({ score, previousBest: best });
            dispatch(quizAttempted({ quizId: quiz.id, score }));
        }
    }

    function choose(question: AssessmentQuestion, index: number) {
        if (question.kind !== "multiple") {
            setAnswers((current) => ({ ...current, [question.id]: [index] }));
            check(question, [index]);
            return;
        }

        setAnswers((current) => {
            const chosen = current[question.id] ?? [];
            const next = chosen.includes(index) ? chosen.filter((i) => i !== index) : [...chosen, index].sort();
            return { ...current, [question.id]: next };
        });
    }

    function retry() {
        setAnswers({});
        setChecked([]);
        setResult(null);
        setAttempt((current) => current + 1);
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

            <div className="quiz-score">
                <p aria-live="polite">
                    <strong>
                        {correctSoFar} of {checked.length} correct
                    </strong>{" "}
                    <span className="muted">
                        · {checked.length} of {total} answered
                    </span>
                </p>
                {/* Always laid out, so the questions don't move when the first answer is picked. */}
                <button type="button" className={`button quiz-again${started ? "" : " is-hidden"}`} onClick={retry}>
                    Try again
                </button>
            </div>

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
                        checked={checked.includes(question.id)}
                        onChoose={(index) => choose(question, index)}
                        onCheck={() => check(question, answers[question.id] ?? [])}
                    />
                ))}
            </ol>

            {result && (
                <div className="quiz-summary" role="status">
                    <p className="quiz-summary-score">
                        <strong>
                            {result.score.correct} of {result.score.total} correct
                        </strong>{" "}
                        ({percent(result.score)}%){newBest && <span className="quiz-summary-best"> New best score</span>}
                    </p>
                    <button type="button" className="button quiz-again" onClick={retry}>
                        Try again
                    </button>
                </div>
            )}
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
    checked: boolean;
    onChoose: (index: number) => void;
    onCheck: () => void;
}

function QuestionView({
    module,
    quiz,
    quizNumber,
    topicId,
    question,
    number,
    chosen,
    checked,
    onChoose,
    onCheck,
}: QuestionProps) {
    const feedbackRef = useRef<HTMLDivElement>(null);
    const wasChecked = useRef(checked);
    const content = useAppSelector((state) => state.lessons.byModuleId[module.id]?.content ?? null);
    const from = useAppSelector((state) => state.curriculum.practiceFrom);
    const marked = topicId !== undefined && from !== null && isAbout(question.relatedIds, from);
    const right = isAnsweredCorrectly(question, chosen);
    const inputType = question.kind === "multiple" ? "checkbox" : "radio";

    // Marking disables the options, so focus moves on to the feedback, which also reads it out.
    useEffect(() => {
        if (checked && !wasChecked.current) {
            feedbackRef.current?.focus({ preventScroll: true });
        }
        wasChecked.current = checked;
    }, [checked]);

    /**
     * Picking a radio marks the question at once, so arrow keys, which would pick as they go, only move between the
     * options here; Space picks.
     */
    function moveWithoutPicking(event: KeyboardEvent<HTMLInputElement>) {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];

        if (inputType !== "radio" || !step) {
            return;
        }

        event.preventDefault();
        const inputs = [...(event.currentTarget.closest(".quiz-options")?.querySelectorAll("input") ?? [])];
        inputs[(inputs.indexOf(event.currentTarget) + step + inputs.length) % inputs.length]?.focus();
    }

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
            checked,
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

                        if (checked) {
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
                                    disabled={checked}
                                    onKeyDown={moveWithoutPicking}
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
                {question.kind === "multiple" && !checked && (
                    <button type="button" className="button primary quiz-check" disabled={chosen.length === 0} onClick={onCheck}>
                        Check answer
                    </button>
                )}
                {checked && (
                    <div className={`quiz-feedback ${right ? "correct" : "incorrect"}`} ref={feedbackRef} tabIndex={-1}>
                        <div className="quiz-feedback-text">
                            <p>
                                <strong>{right ? "Correct." : "Not quite."}</strong>{" "}
                                <span className="explanation">{question.explanation}</span>
                            </p>
                            {!right && !topicId && <RelatedLinks module={module} ids={question.relatedIds} />}
                        </div>
                    </div>
                )}
                <div className="quiz-discuss">
                    <DiscussWithClaude
                        kind="question"
                        subject={`Question ${number}`}
                        modes={checked ? DISCUSS_MODES : UNSCORED_QUESTION_MODES}
                        build={buildPrompt}
                    />
                </div>
            </fieldset>
        </li>
    );
}
