import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { InterviewFile, InterviewQuestion } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { assessmentAnchorPath, deepLinkUrl } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { buildInterviewPrompt, type DiscussMode, INTERVIEW_MODES } from "../discuss/prompts";
import { CodePanel } from "../lessons/CodePanel";
import { readVisitData, writeVisitData } from "../navigation/history";
import { interviewRated, type InterviewRating } from "../progress/progressSlice";
import { RefText } from "../refs/RefText";
import { CoveredTag } from "./CoveredTag";
import { assessmentPromptContext } from "./promptContext";
import { isAbout } from "./related";
import { RelatedLinks } from "./RelatedLinks";
import { Sources } from "./Sources";
import { useEffect, useRef, useState } from "react";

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

interface View {
    /** Null until the reader picks one: then a deep link shows every question, so a filter can't hide its question. */
    filter: Filter | null;
    revealed: Record<string, boolean>;
}

/**
 * The module's interview questions. Each answer stays hidden until the reader asks for it, so they can answer out loud
 * first, then rate themselves. Ratings are saved; a filter brings back the ones to review.
 *
 * The filter and the opened answers are kept with this visit in the browser's history, so Back or Forward to the page
 * finds it as the reader left it. They don't make history entries of their own. A new visit starts the page anew.
 */
export function InterviewPage({ module, data }: Props) {
    const ratings = useAppSelector((state) => state.progress.interviewRatings);
    const viewKey = `interview:${module.id}`;
    const [saved] = useState(() => readVisitData<View>(viewKey));
    const [revealed, setRevealed] = useState<Record<string, boolean>>(saved?.revealed ?? {});
    const [picked, setPicked] = useState<Filter | null>(saved?.filter ?? null);
    const filter = picked ?? "all";
    // Trying a question again clears its rating; it stays listed under the filter it was found with.
    const [retrying, setRetrying] = useState<Record<string, boolean>>({});

    function setFilter(value: Filter) {
        setRetrying({});
        setPicked(value);
    }

    useEffect(() => {
        writeVisitData(viewKey, { filter: picked, revealed } satisfies View);
    }, [viewKey, picked, revealed]);

    const ratingOf = (q: InterviewQuestion) => ratings[q.id];

    const counts = {
        known: data.questions.filter((q) => ratingOf(q) === "known").length,
        review: data.questions.filter((q) => ratingOf(q) === "review").length,
    };

    const shown = data.questions.filter((q) => {
        const rating = ratingOf(q);
        return retrying[q.id] || filter === "all" || (filter === "unrated" ? !rating : rating === filter);
    });

    const allShownOpen = shown.length > 0 && shown.every((q) => revealed[q.id]);

    function toggleAll() {
        setRevealed((current) => ({ ...current, ...Object.fromEntries(shown.map((q) => [q.id, !allShownOpen])) }));
    }

    return (
        <Tag name="InterviewPage">
            <>
                <p className="muted">
                    Answer each question out loud before you open the model answer, then rate yourself. {data.questions.length}{" "}
                    questions · {counts.known} known · {counts.review} to review ·{" "}
                    {data.questions.length - counts.known - counts.review} not rated
                </p>
                <Tag name="Toolbar">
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
                </Tag>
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
                                onRetry={() => {
                                    setRevealed((current) => ({ ...current, [question.id]: false }));
                                    setRetrying((current) => ({ ...current, [question.id]: true }));
                                }}
                            />
                        ))}
                    </ol>
                )}
                <Sources sources={data.sources} />
            </>
        </Tag>
    );
}

interface TopicProps {
    module: CurriculumModule;
    topicId: string;
    questions: InterviewQuestion[];
}

/** A topic's own interview questions, on the topic's page. Opened answers are kept with the visit, as on the module page. */
export function TopicInterview({ module, topicId, questions }: TopicProps) {
    const viewKey = `interview:${topicId}`;
    const [revealed, setRevealed] = useState(() => readVisitData<View>(viewKey)?.revealed ?? {});

    useEffect(() => {
        writeVisitData(viewKey, { filter: null, revealed } satisfies View);
    }, [viewKey, revealed]);

    const allOpen = questions.every((q) => revealed[q.id]);

    return (
        <Tag name="TopicInterview">
            <>
                <p className="muted">Answer each question out loud before you open the model answer, then rate yourself.</p>
                <Tag name="ShowAllButton">
                    <button
                        type="button"
                        className="button"
                        onClick={() => setRevealed(Object.fromEntries(questions.map((q) => [q.id, !allOpen])))}
                    >
                        {allOpen ? "Hide all answers" : "Show all answers"}
                    </button>
                </Tag>
                <ol className="interview-list">
                    {questions.map((question, i) => (
                        <InterviewCard
                            key={question.id}
                            module={module}
                            topicId={topicId}
                            question={question}
                            number={i + 1}
                            open={Boolean(revealed[question.id])}
                            onToggle={() => setRevealed((current) => ({ ...current, [question.id]: !current[question.id] }))}
                            onRetry={() => setRevealed((current) => ({ ...current, [question.id]: false }))}
                        />
                    ))}
                </ol>
            </>
        </Tag>
    );
}

interface CardProps {
    /** Set on a topic's page, where the card's headings sit one level lower. */
    topicId?: string;
    module: CurriculumModule;
    question: InterviewQuestion;
    number: number;
    open: boolean;
    onToggle: () => void;
    /** Hides the answer, for another go at the question. */
    onRetry: () => void;
}

function InterviewCard({ module, topicId, question, number, open, onToggle, onRetry }: CardProps) {
    const Title = topicId ? "h4" : "h3";
    const Part = topicId ? "h5" : "h4";
    const dispatch = useAppDispatch();
    const rating = useAppSelector((state) => state.progress.interviewRatings[question.id]);
    // Kept with the visit, so coming back from a link in a follow-up's answer finds it open.
    const followKey = `follow-ups:${question.id}`;
    const [openFollowUps, setOpenFollowUps] = useState(() => readVisitData<Record<number, boolean>>(followKey) ?? {});

    useEffect(() => {
        writeVisitData(followKey, openFollowUps);
    }, [followKey, openFollowUps]);
    const content = useAppSelector((state) => state.lessons.byModuleId[module.id]?.content ?? null);
    const answerId = `${question.id}-answer`;
    const revealRef = useRef<HTMLButtonElement>(null);
    const from = useAppSelector((state) => state.curriculum.practiceFrom);
    const marked = topicId !== undefined && from !== null && isAbout(question.relatedIds, from);

    /** Clears the self-rating, closes the answers and goes back to the question. */
    function tryAgain() {
        if (rating) {
            dispatch(interviewRated({ questionId: question.id, rating }));
        }

        setOpenFollowUps({});
        onRetry();
        // Without the answer the page is much shorter, so bring the question back into view.
        revealRef.current?.focus({ preventScroll: true });
        revealRef.current?.closest("li")?.scrollIntoView({ block: "nearest" });
    }

    function buildPrompt(mode: DiscussMode) {
        const context = assessmentPromptContext(module, "interview", content, "", question.relatedIds, topicId);
        return buildInterviewPrompt(mode, question, `question Q${number}`, {
            ...context,
            returnUrl: deepLinkUrl(assessmentAnchorPath(topicId ?? module.id, "interview", question.id)),
        });
    }

    return (
        <Tag name="InterviewCard">
            <li className={`interview-card${rating ? ` rated-${rating}` : ""}${marked ? " from-part" : ""}`} id={question.id}>
                {topicId && <CoveredTag id={question.relatedIds[0]} questionId={question.id} />}
                <div className="interview-card-head">
                    <Title>
                        <span className="quiz-number">Q{number}</span> {question.question}
                    </Title>
                    {rating && <span className={`rating-badge rating-${rating}`}>{RATING_NAMES[rating]}</span>}
                </div>
                <div className="interview-actions">
                    <Tag name="RevealButton">
                        <button
                            ref={revealRef}
                            type="button"
                            className="button reveal-button"
                            aria-expanded={open}
                            aria-controls={answerId}
                            onClick={onToggle}
                        >
                            {open ? "Hide answer" : "Show answer"}
                        </button>
                    </Tag>
                    <DiscussWithClaude
                        kind="question"
                        subject={`Question ${number}`}
                        modes={INTERVIEW_MODES}
                        build={buildPrompt}
                    />
                </div>
                <Tag name="Answer">
                    <div id={answerId} className="interview-answer" hidden={!open}>
                        {open && (
                            <>
                                <Part>Model answer</Part>
                                <p className="explanation">
                                    <RefText text={question.answer} />
                                </p>
                                {question.code && <CodePanel example={question.code} label="Example 1" />}
                                <Part>What the interviewer listens for</Part>
                                <ul className="key-points">
                                    {question.keyPoints.map((point) => (
                                        <li key={point}>
                                            <RefText text={point} />
                                        </li>
                                    ))}
                                </ul>
                                {question.followUps.length > 0 && (
                                    <>
                                        <Part>Likely follow-ups</Part>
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
                                                            <RefText text={followUp.answer} />
                                                        </p>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </>
                                )}
                                {!topicId && <RelatedLinks module={module} ids={question.relatedIds} />}
                                <Tag name="Rating">
                                    <div className="rating-row" role="group" aria-label="Rate your answer">
                                        <span className="muted">How did you do?</span>
                                        {(["known", "review"] as const).map((value) => (
                                            <Tag key={value} name="RatingButton">
                                                <button
                                                    type="button"
                                                    className={`button rating-button rating-${value}`}
                                                    aria-pressed={rating === value}
                                                    onClick={() =>
                                                        dispatch(interviewRated({ questionId: question.id, rating: value }))
                                                    }
                                                >
                                                    {RATING_NAMES[value]}
                                                </button>
                                            </Tag>
                                        ))}
                                        <Tag name="TryAgainButton">
                                            <button type="button" className="button" onClick={tryAgain}>
                                                Try again
                                                <span className="visually-hidden"> question {number}</span>
                                            </button>
                                        </Tag>
                                    </div>
                                </Tag>
                            </>
                        )}
                    </div>
                </Tag>
            </li>
        </Tag>
    );
}
