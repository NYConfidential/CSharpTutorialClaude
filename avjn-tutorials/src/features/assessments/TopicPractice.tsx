import "./assessments.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { StatusMessage } from "../../components/StatusMessage";
import { Tag } from "../../components/Tag";
import { type AssessmentKind, assessmentNodeId, type InterviewFile, type QuizFile } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { nodeSelected, practiceFromSet } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { closePanel } from "../navigation/history";
import { TopicInterview } from "./InterviewPage";
import { PracticePanel } from "./PracticePanel";
import { QuizRunner } from "./QuizRunner";
import { formatScore } from "./scoring";
import { Sources } from "./Sources";
import { useTopicPractice } from "./useTopicPractice";
import { useState } from "react";

interface Props {
    module: CurriculumModule;
    topicId: string;
    topicTitle: string;
}

const KINDS: AssessmentKind[] = ["quizzes", "interview"];
const NAMES: Record<AssessmentKind, string> = { quizzes: "Quiz", interview: "Interview" };

function count(n: number, word: string): string {
    return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/**
 * A topic's own quiz and interview questions: at the end of its page, a badge for each that opens it in a panel,
 * with its number of questions. The panel is a place of its own ("2.1.1.quizzes"), so the menu, deep links and Back open and close it.
 */
export function TopicPractice({ module, topicId, topicTitle }: Props) {
    const dispatch = useAppDispatch();
    const files = useTopicPractice(module);
    const practiceFrom = useAppSelector((state) => state.curriculum.practiceFrom);
    const from = practiceFrom?.startsWith(`${topicId}.`) ? practiceFrom : null;
    const restoring = useAppSelector((state) => state.curriculum.restore !== null);
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const best = useAppSelector((state) => state.progress.quizBest);
    const ratings = useAppSelector((state) => state.progress.interviewRatings);

    const openKind =
        KINDS.find((kind) => {
            const id = assessmentNodeId(topicId, kind);
            return selectedNodeId === id || selectedNodeId?.startsWith(`${id}/`);
        }) ?? null;

    // A panel stays filled once opened, so closing and opening it again keeps the answers while the page is open.
    const [opened, setOpened] = useState<Partial<Record<AssessmentKind, true>>>({});

    if (openKind && !opened[openKind]) {
        setOpened({ ...opened, [openKind]: true });
    }

    const quizzes = (files.quizzes?.data as QuizFile | null | undefined)?.quizzes.filter((quiz) => quiz.topicId === topicId);

    const questions = (files.interview?.data as InterviewFile | null | undefined)?.questions.filter(
        (question) => question.topicId === topicId,
    );

    /** What the card says under its heading, and whether there is anything to open. */
    function summary(kind: AssessmentKind): { text: string; written: boolean } {
        const file = kind === "quizzes" ? module.quizFile : module.interviewFile;
        const entry = files[kind];

        if (file && (!entry || entry.status === "idle" || entry.status === "loading")) {
            return { text: "Loading…", written: false };
        }

        if (entry?.status === "failed") {
            return { text: entry.error ?? "Could not load", written: false };
        }

        if (kind === "quizzes" && quizzes?.length) {
            const total = quizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0);
            const scores = quizzes.flatMap((quiz) => (best[quiz.id] ? [formatScore(best[quiz.id])] : []));
            return { text: [count(total, "question"), ...scores.map((s) => `Best: ${s}`)].join(" · "), written: true };
        }

        if (kind === "interview" && questions?.length) {
            const rated = (value: string) => questions.filter((q) => ratings[q.id] === value).length;
            const known = rated("known");
            const review = rated("review");
            const parts = [count(questions.length, "question")];

            if (known) {
                parts.push(`${known} known`);
            }
            if (review) {
                parts.push(`${review} to review`);
            }

            return { text: parts.join(" · "), written: true };
        }

        return { text: "Not written yet.", written: false };
    }

    function panelBody(kind: AssessmentKind) {
        if (kind === "quizzes" && quizzes?.length) {
            return (
                <>
                    {quizzes.map((quiz) => (
                        <QuizRunner key={quiz.id} module={module} quiz={quiz} topicId={topicId} restoring={restoring} />
                    ))}
                    <Sources sources={(files.quizzes!.data as QuizFile).sources} />
                </>
            );
        }

        if (kind === "interview" && questions?.length) {
            return (
                <>
                    <TopicInterview module={module} topicId={topicId} questions={questions} />
                    <Sources sources={(files.interview!.data as InterviewFile).sources} />
                </>
            );
        }

        return <StatusMessage>{summary(kind).text}</StatusMessage>;
    }

    return (
        <Tag name="TopicPractice">
            <div className="practice">
                {KINDS.map((kind) => {
                    const id = assessmentNodeId(topicId, kind);
                    const { text, written } = summary(kind);
                    // The count goes on the badge; a best score or ratings, when there are any, under it.
                    const [count, ...rest] = text.split(" · ");

                    return (
                        <Tag key={kind} name="Card">
                            <section className="node node-practice" id={id}>
                                <h3>
                                    {written ? (
                                        <Tag name="OpenButton">
                                            <button
                                                type="button"
                                                className="level-label level-link practice-open"
                                                aria-haspopup="dialog"
                                                aria-label={`Open ${NAMES[kind].toLowerCase()}, ${count}`}
                                                onClick={() => {
                                                    dispatch(practiceFromSet(null));
                                                    dispatch(nodeSelected(id));
                                                }}
                                            >
                                                {NAMES[kind]} · {parseInt(count, 10)}
                                            </button>
                                        </Tag>
                                    ) : (
                                        NAMES[kind]
                                    )}
                                </h3>
                                {(!written || rest.length > 0) && <p className="muted">{written ? rest.join(" · ") : text}</p>}
                                {opened[kind] && (
                                    <PracticePanel
                                        open={openKind === kind}
                                        title={`${NAMES[kind]}: ${topicTitle}`}
                                        fromTop={selectedNodeId === id && !from}
                                        backTo={levelLabel(from ?? topicId)}
                                        onClose={() => {
                                            if (openKind === kind) {
                                                closePanel(topicId, dispatch);
                                            }
                                        }}
                                    >
                                        {panelBody(kind)}
                                    </PracticePanel>
                                )}
                            </section>
                        </Tag>
                    );
                })}
            </div>
        </Tag>
    );
}
