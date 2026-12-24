import "./assessments.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { type AssessmentKind, assessmentNodeId, type InterviewFile, type QuizFile } from "../../types/assessment";
import { nodeSelected, practiceFromSet } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { pageIdOf } from "../curriculum/pages";
import { hasTopicPractice } from "./hasTopicPractice";
import { isAbout } from "./related";

const NAMES: Record<AssessmentKind, string> = { quizzes: "Quiz", interview: "Interview" };

/**
 * Under the title of a topic or the end of a subsection: a button for its quiz questions and one for its interview questions, when
 * the topic has any about it. Each opens the topic's panel, holding all of them, at this part's first one, or at the one
 * the reader left to come and read it. The panel's Back button returns here.
 */
export function SectionPractice({ id }: { id: string }) {
    const dispatch = useAppDispatch();
    const topicId = pageIdOf(id);
    // Under the topic's own title the buttons open everything from the top, as the cards at its end do.
    const whole = id === topicId;
    const module = useAppSelector((state) => state.curriculum.data?.modules.find((m) => m.id === id.split(".")[0]));
    const quizData = useAppSelector((state) => (module?.quizFile ? state.assessments.byFile[module.quizFile]?.data : undefined));

    const interviewData = useAppSelector((state) =>
        module?.interviewFile ? state.assessments.byFile[module.interviewFile]?.data : undefined,
    );

    const spot = useAppSelector((state) => state.curriculum.practiceSpot);

    if (!hasTopicPractice(module)) {
        return null;
    }

    const questions: Record<AssessmentKind, { id: string; relatedIds: string[] }[]> = {
        quizzes:
            (quizData as QuizFile | undefined)?.quizzes
                .filter((quiz) => quiz.topicId === topicId)
                .flatMap((quiz) => quiz.questions) ?? [],
        interview: (interviewData as InterviewFile | undefined)?.questions.filter((q) => q.topicId === topicId) ?? [],
    };

    const buttons = (["quizzes", "interview"] as const).flatMap((kind) => {
        const about = questions[kind].filter((q) => isAbout(q.relatedIds, id));

        if (about.length === 0) {
            return [];
        }

        const target = about.find((q) => q.id === spot) ?? about[0];

        return (
            <Tag key={kind} name={kind === "quizzes" ? "QuizButton" : "InterviewButton"}>
                <button
                    type="button"
                    className="part-button"
                    aria-haspopup="dialog"
                    aria-label={`${NAMES[kind]} on ${levelLabel(id)}, ${about.length} questions`}
                    onClick={() => {
                        const panel = assessmentNodeId(topicId, kind);
                        dispatch(practiceFromSet(whole ? null : id));
                        dispatch(nodeSelected(whole ? panel : `${panel}/${target.id}`));
                    }}
                >
                    {NAMES[kind]}
                    <span className="part-count">{about.length}</span>
                </button>
            </Tag>
        );
    });

    return buttons.length ? (
        <Tag name="SectionPractice">
            <div className="part-practice">{buttons}</div>
        </Tag>
    ) : null;
}
