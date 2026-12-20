import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { StatusMessage } from "../../components/StatusMessage";
import type { ContentNode } from "../../types/lesson";
import { selectSelectedLesson } from "../curriculum/curriculumSlice";
import { collectSubsectionIds, fetchModuleContent, findNode, selectModuleEntry } from "./lessonsSlice";
import { SubsectionView } from "./SubsectionView";
import { useEffect } from "react";

function NodeView({ node }: { node: ContentNode }) {
    if (node.level === "subsection") {
        return <SubsectionView node={node} />;
    }

    const Heading = node.level === "section" ? "h4" : "h3";

    return (
        <section className={`node node-${node.level}`}>
            <Heading>
                {node.id} {node.title}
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

    useEffect(() => {
        if (selected) {
            dispatch(fetchModuleContent(selected.module));
        }
    }, [dispatch, selected]);

    if (!selected) {
        return <StatusMessage>Pick a lesson from the list to start.</StatusMessage>;
    }

    const { module, lesson } = selected;

    const title = (
        <h2>
            Lesson {lesson.id}: {lesson.title}
        </h2>
    );

    if (module.contentFile === null) {
        return (
            <div className="lesson-page">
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
                Lesson {lesson.id} is missing from {module.contentFile}.
            </StatusMessage>
        );
    }

    const subsectionIds = collectSubsectionIds(node);
    const doneCount = subsectionIds.filter((id) => completed[id]).length;

    return (
        <div className="lesson-page">
            {title}
            <p className="muted">
                {doneCount} of {subsectionIds.length} subsections done
            </p>
            {node.children.map((child) => (
                <NodeView key={child.id} node={child} />
            ))}
        </div>
    );
}
