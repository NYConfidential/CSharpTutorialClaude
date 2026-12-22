import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CurriculumModule } from "../../types/curriculum";
import { type AssessmentEntry, fetchAssessmentFile } from "./assessmentsSlice";
import { useEffect } from "react";

interface TopicPracticeFiles {
    quizzes: AssessmentEntry | undefined;
    interview: AssessmentEntry | undefined;
    /** Nothing is still on its way, so the page won't grow any more. */
    settled: boolean;
}

/** Loads the files that hold a module's quizzes and interview questions for its topic pages; null loads nothing. */
export function useTopicPractice(module: CurriculumModule | null): TopicPracticeFiles {
    const dispatch = useAppDispatch();
    const quizFile = module?.quizFile;
    const interviewFile = module?.interviewFile;
    const quizzes = useAppSelector((state) => (quizFile ? state.assessments.byFile[quizFile] : undefined));
    const interview = useAppSelector((state) => (interviewFile ? state.assessments.byFile[interviewFile] : undefined));

    useEffect(() => {
        for (const file of [quizFile, interviewFile]) {
            if (file) {
                dispatch(fetchAssessmentFile(file));
            }
        }
    }, [dispatch, quizFile, interviewFile]);

    const done = (file: string | null | undefined, entry: AssessmentEntry | undefined) =>
        !file || entry?.status === "succeeded" || entry?.status === "failed";

    return { quizzes, interview, settled: done(quizFile, quizzes) && done(interviewFile, interview) };
}
