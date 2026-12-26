import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { breakable } from "../../components/breakable";
import { StatusMessage } from "../../components/StatusMessage";
import { Tag } from "../../components/Tag";
import type { ContentNode, TypeDeclaration } from "../../types/lesson";
import { hasTopicPractice } from "../assessments/hasTopicPractice";
import { SectionPractice } from "../assessments/SectionPractice";
import { TopicPractice } from "../assessments/TopicPractice";
import { useTopicPractice } from "../assessments/useTopicPractice";
import { nodeSelected, selectSelectedPage } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { levelPath } from "../curriculum/levelLabels";
import { anchorElementId, showDeepLinkTarget } from "../discuss/deepLinks";
import { restoreScroll } from "../navigation/scrollPosition";
import { LessonOverview, ModuleOverview } from "./LessonOverview";
import { fetchModuleContent, findNode, selectModuleEntry } from "./lessonsSlice";
import { PageCheck } from "./PageCheck";
import { PageNav } from "./PageNav";
import { SubsectionView } from "./SubsectionView";
import { topicTypes } from "./topicTypes.ts";
import { TopicTypes } from "./TopicTypes.tsx";
import { useKeepPlace } from "./useKeepPlace";
import { useScrollSpy } from "./useScrollSpy";
import { useDeferredValue, useEffect, useRef } from "react";

interface NodeProps {
    node: ContentNode;
    /** The types listed at the top of the topic's page. */
    types: TypeDeclaration[];
    onPick: () => void;
}

function NodeView({ node, types, onPick }: NodeProps) {
    if (node.level === "subsection") {
        return <SubsectionView node={node} topicTypes={types} onPick={onPick} />;
    }

    return (
        <Tag name="NodeView">
            <section className={`node node-${node.level}`} id={node.id}>
                <Tag name="Heading">
                    <h3 className="level-head">
                        <LevelLabel id={node.id} reveal />{" "}
                        <Tag name="TitleButton">
                            <button
                                type="button"
                                className="head-title"
                                title="Scroll this section to the top"
                                onClick={(event) => event.currentTarget.closest("section")?.scrollIntoView({ block: "start" })}
                            >
                                {breakable(node.title)}
                            </button>
                        </Tag>
                    </h3>
                </Tag>
                {node.children.map((child) => (
                    <NodeView key={child.id} node={child} types={types} onPick={onPick} />
                ))}
            </section>
        </Tag>
    );
}

/** A lesson's overview page or a topic's page. */
export function LessonPage({ onPick }: { onPick: () => void }) {
    const dispatch = useAppDispatch();
    const selected = useAppSelector(selectSelectedPage);
    const loaded = useAppSelector((state) => (selected ? selectModuleEntry(state, selected.module.id) : undefined));
    // A module that has just arrived is rendered in slices, so that building its first page doesn't freeze the phone.
    const rendered = useDeferredValue(loaded);
    const entry = rendered === loaded ? loaded : undefined;
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const restore = useAppSelector((state) => state.curriculum.restore);
    const keptAt = useAppSelector((state) => state.curriculum.keptAt);
    const pageRef = useRef<HTMLDivElement>(null);
    // A module's page lists its lessons from the outline, so it needn't wait for the module's content.
    const ready = selected?.lesson === null || selected?.module.contentFile === null || entry?.status === "succeeded";
    const practice = useTopicPractice(selected?.topic && hasTopicPractice(selected.module) ? selected.module : null);
    // A place inside the quizzes or interview questions, or the way back to one, has to wait for their files.
    const waiting = !practice.settled && (restore !== null || /quizzes|interview/.test(selectedNodeId ?? ""));

    useScrollSpy(pageRef, selected?.id ?? null, ready, navigationCount);
    useKeepPlace(pageRef);

    useEffect(() => {
        if (selected) {
            dispatch(fetchModuleContent(selected.module));
        }
    }, [dispatch, selected]);

    // After each pick, show the picked item: a page from its top, anything below its title at its heading.
    // Back and Forward return to where the reader had scrolled instead.
    useEffect(() => {
        const page = pageRef.current;

        if (!ready || waiting || !page || !selectedNodeId || keptAt === navigationCount) {
            return;
        }

        const restoring = restore && restoreScroll(restore);

        if (restoring) {
            return restoring;
        }

        const target = selectedNodeId !== selected?.id ? document.getElementById(anchorElementId(selectedNodeId)) : null;

        if (target) {
            // A deep link points at an example or question: ring it briefly so the eye finds it.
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
    }, [ready, waiting, selected, selectedNodeId, navigationCount, restore, keptAt]);

    if (!selected) {
        return <StatusMessage>Pick a lesson from the list to start.</StatusMessage>;
    }

    const { id, module, lesson, topic } = selected;

    // A link on the page, so Back returns here rather than to the menu.
    function open(pageId: string) {
        dispatch(nodeSelected(pageId));
        onPick();
    }

    if (!lesson) {
        return (
            <Tag name="LessonPage">
                <div className="lesson-page" ref={pageRef}>
                    <Tag name="Heading">
                        <h2 className="level-head">
                            <LevelLabel id={id} reveal /> <span>{breakable(module.title)}</span>
                        </h2>
                    </Tag>
                    {module.contentFile === null && <StatusMessage>This module's content hasn't been written yet.</StatusMessage>}
                    <ModuleOverview module={module} onPick={onPick} />
                    <PageNav current={selected} onPick={onPick} />
                </div>
            </Tag>
        );
    }

    const title = (
        <>
            <Tag name="Breadcrumb">
                <p className="breadcrumb level-head">
                    <LevelLabel id={module.id} reveal />{" "}
                    <Tag name="TitleButton">
                        <button
                            type="button"
                            className="head-title"
                            title="Back to the module's lessons"
                            onClick={() => open(module.id)}
                        >
                            {breakable(module.title)}
                        </button>
                    </Tag>
                </p>
            </Tag>
            {topic && (
                <Tag name="Breadcrumb">
                    <p className="breadcrumb level-head">
                        <LevelLabel id={lesson.id} reveal />{" "}
                        <Tag name="TitleButton">
                            <button
                                type="button"
                                className="head-title"
                                title="Open the lesson page"
                                onClick={() => open(lesson.id)}
                            >
                                {breakable(lesson.title)}
                            </button>
                        </Tag>
                    </p>
                </Tag>
            )}
            <Tag name="Heading">
                <h2 className="level-head">
                    <LevelLabel id={id} reveal />{" "}
                    {topic ? (
                        <span>{breakable(selected.title)}</span>
                    ) : (
                        <Tag name="TitleButton">
                            <button
                                type="button"
                                className="head-title"
                                title="Back to the module's lessons"
                                onClick={() => open(module.id)}
                            >
                                {breakable(selected.title)}
                            </button>
                        </Tag>
                    )}
                </h2>
            </Tag>
        </>
    );

    if (module.contentFile === null) {
        return (
            <Tag name="LessonPage">
                <div className="lesson-page" ref={pageRef}>
                    {title}
                    <StatusMessage>This module's content hasn't been written yet.</StatusMessage>
                    <PageNav current={selected} onPick={onPick} />
                </div>
            </Tag>
        );
    }

    if (!entry || entry.status === "loading" || entry.status === "idle") {
        return <StatusMessage>Loading {module.title}…</StatusMessage>;
    }

    if (entry.status === "failed" || !entry.content) {
        return <StatusMessage tone="error">{entry.error}</StatusMessage>;
    }

    const node = findNode(entry.content, id);

    if (!node || node.level === "subsection") {
        return (
            <StatusMessage tone="error">
                {topic ? "Topic" : "Lesson"} {levelPath(id)} is missing from {module.contentFile}.
            </StatusMessage>
        );
    }

    const types = topic ? topicTypes(node) : [];

    return (
        <Tag name="LessonPage">
            <div className="lesson-page" ref={pageRef}>
                {title}
                {topic ? (
                    <>
                        <SectionPractice id={id} />
                        <TopicTypes key={`types-${id}`} topic={node} />
                        {node.children.map((child) => (
                            <NodeView key={child.id} node={child} types={types} onPick={onPick} />
                        ))}
                        {hasTopicPractice(module) && (
                            <TopicPractice key={id} module={module} topicId={id} topicTitle={selected.title} />
                        )}
                    </>
                ) : (
                    <LessonOverview lesson={lesson} goal={node.goal} onPick={onPick} />
                )}
                <PageCheck page={selected} />
                <PageNav current={selected} onPick={onPick} />
                <div className="lesson-end" aria-hidden="true" />
            </div>
        </Tag>
    );
}
