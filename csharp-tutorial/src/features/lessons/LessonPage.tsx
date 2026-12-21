import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { StatusMessage } from "../../components/StatusMessage";
import type { ContentNode } from "../../types/lesson";
import { selectSelectedLesson } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { levelPath } from "../curriculum/levelLabels";
import { showDeepLinkTarget } from "../discuss/deepLinks";
import { restoreScroll } from "../navigation/scrollPosition";
import { collectSubsectionIds, fetchModuleContent, findNode, selectModuleEntry } from "./lessonsSlice";
import { SubsectionView } from "./SubsectionView";
import { useKeepPlace } from "./useKeepPlace";
import { useScrollSpy } from "./useScrollSpy";
import { useEffect, useRef } from "react";

function NodeView({ node }: { node: ContentNode }) {
    if (node.level === "subsection") {
        return <SubsectionView node={node} />;
    }

    const Heading = node.level === "section" ? "h4" : "h3";

    return (
        <section className={`node node-${node.level}`} id={node.id}>
            <Heading>
                <LevelLabel id={node.id} reveal /> {node.title}
            </Heading>
            {node.children.map((child) => (
                <NodeView key={child.id} node={child} />
            ))}
        </section>
    );
}

export function LessonPage() {
    const dispatch = useAppDispatch();
    const selected = useAppSelector(selectSelectedLesson);
    const entry = useAppSelector((state) => (selected ? selectModuleEntry(state, selected.module.id) : undefined));
    const completed = useAppSelector((state) => state.progress.completed);
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const restore = useAppSelector((state) => state.curriculum.restore);
    const pageRef = useRef<HTMLDivElement>(null);
    const ready = selected?.module.contentFile === null || entry?.status === "succeeded";

    useScrollSpy(pageRef, selected?.lesson.id ?? null, ready, navigationCount);
    useKeepPlace(pageRef);

    useEffect(() => {
        if (selected) {
            dispatch(fetchModuleContent(selected.module));
        }
    }, [dispatch, selected]);

    // After each pick in the contents menu, show the picked item: a lesson from its top, a topic or section at its heading.
    // Back and Forward return to where the reader had scrolled instead.
    useEffect(() => {
        const page = pageRef.current;

        if (!ready || !page || !selectedNodeId) {
            return;
        }

        const restoring = restore && restoreScroll(restore);

        if (restoring) {
            return restoring;
        }

        const target = selectedNodeId.split(".").length > 2 ? document.getElementById(selectedNodeId) : null;

        if (target) {
            // A deep link points at an example or question inside a subsection: ring it briefly so the eye finds it.
            if (!target.matches(".node, .subsection")) {
                return showDeepLinkTarget(target);
            }

            target.scrollIntoView({ block: "start" });
        } else {
            const main = page.closest("main");
            // On phones the whole page scrolls rather than the lesson pane.
            if (main && getComputedStyle(main).overflowY === "visible") {
                window.scrollTo({ top: 0 });
            } else {
                main?.scrollTo({ top: 0 });
            }
        }
    }, [ready, selectedNodeId, navigationCount, restore]);

    if (!selected) {
        return <StatusMessage>Pick a lesson from the list to start.</StatusMessage>;
    }

    const { module, lesson } = selected;

    const title = (
        <>
            <p className="breadcrumb muted">
                <LevelLabel id={module.id} reveal /> {module.title}
            </p>
            <h2>
                <LevelLabel id={lesson.id} reveal /> {lesson.title}
            </h2>
        </>
    );

    if (module.contentFile === null) {
        return (
            <div className="lesson-page" ref={pageRef}>
                {title}
                <StatusMessage>This module's content hasn't been written yet.</StatusMessage>
            </div>
        );
    }

    if (!entry || entry.status === "loading" || entry.status === "idle") {
        return <StatusMessage>Loading {module.title}…</StatusMessage>;
    }

    if (entry.status === "failed" || !entry.content) {
        return <StatusMessage tone="error">{entry.error}</StatusMessage>;
    }

    const node = findNode(entry.content, lesson.id);

    if (!node || node.level === "subsection") {
        return (
            <StatusMessage tone="error">
                Lesson {levelPath(lesson.id)} is missing from {module.contentFile}.
            </StatusMessage>
        );
    }

    const subsectionIds = collectSubsectionIds(node);
    const doneCount = subsectionIds.filter((id) => completed[id]).length;

    return (
        <div className="lesson-page" ref={pageRef}>
            {title}
            <p className="muted">
                {doneCount} of {subsectionIds.length} subsections done
            </p>
            {node.children.map((child) => (
                <NodeView key={child.id} node={child} />
            ))}
            <div className="lesson-end" aria-hidden="true" />
        </div>
    );
}
