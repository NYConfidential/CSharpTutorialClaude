import "./assessments.css";
import { useAppSelector } from "../../app/hooks";
import { StatusMessage } from "../../components/StatusMessage";
import { type AssessmentKind, assessmentNodeId, type InterviewFile, type QuizFile } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import { LevelLabel } from "../curriculum/LevelLabel";
import { ASSESSMENT_NAMES } from "../curriculum/levelLabels";
import { TopicInterview } from "./InterviewPage";
import { QuizRunner } from "./QuizRunner";
import { Sources } from "./Sources";
import { useTopicPractice } from "./useTopicPractice";

interface Props {
    module: CurriculumModule;
    topicId: string;
}

/** A topic's own quiz and interview questions, at the end of its page. */
export function TopicPractice({ module, topicId }: Props) {
    const files = useTopicPractice(module);
    const restoring = useAppSelector((state) => state.curriculum.restore !== null);

    function renderPart(kind: AssessmentKind) {
        const id = assessmentNodeId(topicId, kind);
        const file = kind === "quizzes" ? module.quizFile : module.interviewFile;
        const entry = files[kind];
        const name = ASSESSMENT_NAMES[kind].toLowerCase();
        const soon = <StatusMessage>This topic's {name} haven't been written yet.</StatusMessage>;
        let body;

        if (!file) {
            body = soon;
        } else if (!entry || entry.status === "idle" || entry.status === "loading") {
            body = <StatusMessage>Loading {name}…</StatusMessage>;
        } else if (entry.status === "failed" || !entry.data) {
            body = <StatusMessage tone="error">{entry.error}</StatusMessage>;
        } else if (kind === "quizzes") {
            const data = entry.data as QuizFile;
            const quizzes = data.quizzes.filter((quiz) => quiz.topicId === topicId);

            body = quizzes.length ? (
                <>
                    {quizzes.map((quiz) => (
                        <QuizRunner key={quiz.id} module={module} quiz={quiz} topicId={topicId} restoring={restoring} />
                    ))}
                    <Sources sources={data.sources} />
                </>
            ) : (
                soon
            );
        } else {
            const data = entry.data as InterviewFile;
            const questions = data.questions.filter((question) => question.topicId === topicId);

            body = questions.length ? (
                <>
                    <TopicInterview module={module} topicId={topicId} questions={questions} />
                    <Sources sources={data.sources} />
                </>
            ) : (
                soon
            );
        }

        return (
            <section className="node node-practice" id={id}>
                <h3>
                    <LevelLabel id={id} reveal /> {ASSESSMENT_NAMES[kind]}
                </h3>
                {body}
            </section>
        );
    }

    return (
        <div className="practice">
            {renderPart("quizzes")}
            {renderPart("interview")}
        </div>
    );
}
