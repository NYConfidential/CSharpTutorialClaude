import "./assessments.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { StatusMessage } from "../../components/StatusMessage";
import { Tag } from "../../components/Tag";
import type { InterviewFile, QuizFile } from "../../types/assessment";
import { assessmentNodeId } from "../../types/assessment";
import { selectSelectedAssessmentModule } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { ASSESSMENT_NAMES } from "../curriculum/levelLabels";
import { showDeepLinkTarget } from "../discuss/deepLinks";
import { fetchModuleContent } from "../lessons/lessonsSlice";
import { restoreScroll } from "../navigation/scrollPosition";
import { fetchAssessmentFile } from "./assessmentsSlice";
import { InterviewPage } from "./InterviewPage";
import { QuizzesPage } from "./QuizzesPage";
import { useEffect, useRef } from "react";

/** A module's Quizzes or Interview Questions page, opened from the contents menu. */
export function AssessmentPage() {
    const dispatch = useAppDispatch();
    const selected = useAppSelector(selectSelectedAssessmentModule);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const file = selected ? (selected.kind === "quizzes" ? selected.module.quizFile : selected.module.interviewFile) : null;
    const entry = useAppSelector((state) => (file ? state.assessments.byFile[file] : undefined));
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const restore = useAppSelector((state) => state.curriculum.restore);
    const pageRef = useRef<HTMLDivElement>(null);
    const loaded = entry?.status === "succeeded";

    useEffect(() => {
        if (file) {
            dispatch(fetchAssessmentFile(file));
        }
    }, [dispatch, file]);

    // Lesson titles are used for the "Review" links, so load the module's lessons too.
    useEffect(() => {
        if (selected) {
            dispatch(fetchModuleContent(selected.module));
        }
    }, [dispatch, selected]);

    // Each pick in the menu shows the page from its top; a deep link to a question scrolls to it and rings it once the
    // file has loaded and the question is on the page. Back and Forward return to where the reader had scrolled, once
    // the file is on the page.
    useEffect(() => {
        const page = pageRef.current;

        if (!page || (restore && !loaded)) {
            return;
        }

        const restoring = restore && restoreScroll(restore);

        if (restoring) {
            return restoring;
        }

        const target = selectedNodeId ? page.querySelector<HTMLElement>(`[id="${CSS.escape(selectedNodeId)}"]`) : null;

        if (target) {
            return showDeepLinkTarget(target);
        }

        const main = page.closest("main");
        // On phones the whole page scrolls rather than the content pane.
        if (main && getComputedStyle(main).overflowY === "visible") {
            window.scrollTo({ top: 0 });
        } else {
            main?.scrollTo({ top: 0 });
        }
    }, [navigationCount, selectedNodeId, loaded, restore]);

    if (!selected) {
        return null;
    }

    const { module, kind } = selected;
    const id = assessmentNodeId(module.id, kind);

    let body;

    if (!file) {
        body = <StatusMessage>This module's {ASSESSMENT_NAMES[kind].toLowerCase()} haven't been written yet.</StatusMessage>;
    } else if (!entry || entry.status === "idle" || entry.status === "loading") {
        body = <StatusMessage>Loading {ASSESSMENT_NAMES[kind].toLowerCase()}…</StatusMessage>;
    } else if (entry.status === "failed" || !entry.data) {
        body = <StatusMessage tone="error">{entry.error}</StatusMessage>;
    } else if (kind === "quizzes") {
        body = <QuizzesPage key={module.id} module={module} data={entry.data as QuizFile} />;
    } else {
        // Each visit starts with the filter and answers it had, so a new one starts the page anew.
        body = <InterviewPage key={navigationCount} module={module} data={entry.data as InterviewFile} />;
    }

    return (
        <Tag name="AssessmentPage">
            <div className={`assessment-page assessment-${kind}`} ref={pageRef}>
                <Tag name="Breadcrumb">
                    <p className="breadcrumb muted">
                        <LevelLabel id={module.id} reveal /> <span>{module.title}</span>
                    </p>
                </Tag>
                <Tag name="Heading">
                    <h2>
                        <LevelLabel id={id} reveal /> <span>{ASSESSMENT_NAMES[kind]}</span>
                    </h2>
                </Tag>
                {body}
            </div>
        </Tag>
    );
}
