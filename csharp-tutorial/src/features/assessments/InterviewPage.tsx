import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { InterviewFile, InterviewQuestion } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { assessmentAnchorPath, deepLinkUrl } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { buildInterviewPrompt, type DiscussMode, INTERVIEW_MODES } from "../discuss/prompts";
import { CodePanel } from "../lessons/CodePanel";
import { interviewRated, type InterviewRating } from "../progress/progressSlice";
import { assessmentPromptContext } from "./promptContext";
import { RelatedLinks } from "./RelatedLinks";
import { Sources } from "./Sources";
import { useState } from "react";

interface Props {
    module: CurriculumModule;
    data: InterviewFile;
}

type Filter = "all" | "review" | "unrated" | "known";

const FILTERS: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "unrated", label: "Not rated" },
    { value: "review", label: "Review again" },
    { value: "known", label: "I knew it" },
];

const RATING_NAMES: Record<InterviewRating, string> = {
    known: "I knew it",
    review: "Review again",
};

/**
 * The module's interview questions. Each answer stays hidden until the reader asks for it, so they can answer out loud
 * first, then rate themselves. Ratings are saved; a filter brings back the ones to review.
 */
export function InterviewPage({ module, data }: Props) {
    const ratings = useAppSelector((state) => state.progress.interviewRatings);
    const [revealed, setRevealed] = useState<Record<string, boolean>>({});
    const [picked, setPicked] = useState<{ filter: Filter; at: number }>({ filter: "all", at: -1 });
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const linked = useAppSelector((state) => data.questions.some((q) => q.id === state.curriculum.selectedNodeId));
    // A deep link to a question shows every question, so a filter can't hide the one it points to.
    const filter = linked && picked.at !== navigationCount ? "all" : picked.filter;
    const setFilter = (value: Filter) => setPicked({ filter: value, at: navigationCount });

    const ratingOf = (q: InterviewQuestion) => ratings[q.id];

    const counts = {
        known: data.questions.filter((q) => ratingOf(q) === "known").length,
        review: data.questions.filter((q) => ratingOf(q) === "review").length,
    };

    const shown = data.questions.filter((q) => {
        const rating = ratingOf(q);
        return filter === "all" || (filter === "unrated" ? !rating : rating === filter);
    });

    const allShownOpen = shown.length > 0 && shown.every((q) => revealed[q.id]);

    function toggleAll() {
        setRevealed((current) => ({ ...current, ...Object.fromEntries(shown.map((q) => [q.id, !allShownOpen])) }));
    }

    return (
        <>
            <p className="muted">
                Answer each question out loud before you open the model answer, then rate yourself. {data.questions.length}{" "}
                questions · {counts.known} known · {counts.review} to review ·{" "}
                {data.questions.length - counts.known - counts.review} not rated
            </p>
            <div className="interview-toolbar">
                <fieldset className="segmented">
                    <legend className="visually-hidden">Show</legend>
                    {FILTERS.map((f) => (
                        <label key={f.value} className="choice segmented-option">
                            <input
                                type="radio"
                                name="interview-filter"
                                checked={filter === f.value}
                                onChange={() => setFilter(f.value)}
                            />
                            <span>{f.label}</span>
                        </label>
                    ))}
                </fieldset>
                <button type="button" className="button" onClick={toggleAll} disabled={shown.length === 0}>
                    {allShownOpen ? "Hide all answers" : "Show all answers"}
                </button>
            </div>
            {shown.length === 0 ? (
                <p className="muted interview-empty">No questions match this filter.</p>
            ) : (
                <ol className="interview-list">
                    {shown.map((question) => (
                        <InterviewCard
                            key={question.id}
                            module={module}
                            question={question}
                            number={data.questions.indexOf(question) + 1}
                            open={Boolean(revealed[question.id])}
                            onToggle={() => setRevealed((current) => ({ ...current, [question.id]: !current[question.id] }))}
                        />
                    ))}
                </ol>
            )}
            <Sources sources={data.sources} />
        </>
    );
}

interface CardProps {
    module: CurriculumModule;
    question: InterviewQuestion;
    number: number;
    open: boolean;
    onToggle: () => void;
}

function InterviewCard({ module, question, number, open, onToggle }: CardProps) {
    const dispatch = useAppDispatch();
    const rating = useAppSelector((state) => state.progress.interviewRatings[question.id]);
    const [openFollowUps, setOpenFollowUps] = useState<Record<number, boolean>>({});
    const content = useAppSelector((state) => state.lessons.byModuleId[module.id]?.content ?? null);
    const answerId = `${question.id}-answer`;

    function buildPrompt(mode: DiscussMode) {
        const context = assessmentPromptContext(module, "interview", content, "", question.relatedIds);
        return buildInterviewPrompt(mode, question, `question Q${number}`, {
            ...context,
            returnUrl: deepLinkUrl(assessmentAnchorPath(module.id, "interview", question.id)),
        });
    }

    return (
        <li className={`interview-card${rating ? ` rated-${rating}` : ""}`} id={question.id}>
            <div className="interview-card-head">
                <h3>
                    <span className="quiz-number">Q{number}</span> {question.question}
                </h3>
                {rating && <span className={`rating-badge rating-${rating}`}>{RATING_NAMES[rating]}</span>}
            </div>
            <div className="interview-actions">
                <button
                    type="button"
                    className="button reveal-button"
                    aria-expanded={open}
                    aria-controls={answerId}
                    onClick={onToggle}
                >
                    {open ? "Hide answer" : "Show answer"}
                </button>
                <DiscussWithClaude kind="question" subject={`Question ${number}`} modes={INTERVIEW_MODES} build={buildPrompt} />
            </div>
            <div id={answerId} className="interview-answer" hidden={!open}>
                {open && (
                    <>
                        <h4>Model answer</h4>
                        <p className="explanation">{question.answer}</p>
                        {question.code && <CodePanel example={question.code} label="Example 1" />}
                        <h4>What the interviewer listens for</h4>
                        <ul className="key-points">
                            {question.keyPoints.map((point) => (
                                <li key={point}>{point}</li>
                            ))}
                        </ul>
                        {question.followUps.length > 0 && (
                            <>
                                <h4>Likely follow-ups</h4>
                                <ul className="follow-ups">
                                    {question.followUps.map((followUp, i) => {
                                        const followOpen = Boolean(openFollowUps[i]);
                                        const id = `${question.id}-follow-${i + 1}`;
                                        return (
                                            <li key={followUp.question}>
                                                <p className="follow-up-question">{followUp.question}</p>
                                                <button
                                                    type="button"
                                                    className="link-button"
                                                    aria-expanded={followOpen}
                                                    aria-controls={id}
                                                    onClick={() => setOpenFollowUps((c) => ({ ...c, [i]: !c[i] }))}
                                                >
                                                    {followOpen ? "Hide answer" : "Show answer"}
                                                </button>
                                                <p id={id} className="explanation follow-up-answer" hidden={!followOpen}>
                                                    {followUp.answer}
                                                </p>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </>
                        )}
                        <RelatedLinks module={module} ids={question.relatedIds} />
                        <div className="rating-row" role="group" aria-label="Rate your answer">
                            <span className="muted">How did you do?</span>
                            {(["known", "review"] as const).map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    className={`button rating-button rating-${value}`}
                                    aria-pressed={rating === value}
                                    onClick={() => dispatch(interviewRated({ questionId: question.id, rating: value }))}
                                >
                                    {RATING_NAMES[value]}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </li>
    );
}
