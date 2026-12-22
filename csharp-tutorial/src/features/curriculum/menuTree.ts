/**
 * Builds the contents menu: module → lesson → topic → section → subsection.
 * After its lessons, every module lists its Quizzes and Interview Questions pages. In a tutorial with topicPractice,
 * every topic instead lists its own, after its sections.
 * Modules, lessons and topics come from curriculum.json; sections and subsections come from the module's content file,
 * which is fetched when the menu first opens that module.
 */

import { type AssessmentKind, assessmentNodeId } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import type { ContentNode, ModuleContent } from "../../types/lesson";
import { findNode } from "../lessons/lessonsSlice";
import { ASSESSMENT_NAMES } from "./levelLabels";

export type MenuLevel = "module" | "lesson" | "topic" | "section" | "subsection" | AssessmentKind;

export interface MenuItem {
    id: string;
    title: string;
    level: MenuLevel;
    /** 0 for modules, 4 for subsections. */
    depth: number;
    module: CurriculumModule;
    children: MenuItem[];
    /** True when the item has, or may have once its module loads, children. */
    expandable: boolean;
    /** A topic whose sections are still loading. */
    loading: boolean;
    /** A module, or a module's or topic's quizzes or interview questions, that hasn't been written yet. */
    soon: boolean;
}

interface ModuleEntryLike {
    status: string;
    content: ModuleContent | null;
}

/** "13.5.2" → "13.5"; a module has no parent. */
export function parentId(id: string): string | null {
    const cut = id.lastIndexOf(".");
    return cut === -1 ? null : id.slice(0, cut);
}

/** The children of a content node at one level, or none when the node is missing. */
function childrenAt(node: ContentNode | null, level: "section" | "subsection"): ContentNode[] {
    return !node || node.level === "subsection" ? [] : node.children.filter((child) => child.level === level);
}

/** The Quizzes and Interview Questions items of a module or a topic. */
function practiceItems(module: CurriculumModule, ownerId: string, depth: number): MenuItem[] {
    return (["quizzes", "interview"] as const).map((kind) => ({
        id: assessmentNodeId(ownerId, kind),
        // A topic has one quiz of its own, a module several.
        title: depth > 1 && kind === "quizzes" ? "Quiz" : ASSESSMENT_NAMES[kind],
        level: kind,
        depth,
        module,
        children: [],
        expandable: false,
        loading: false,
        soon: !(kind === "quizzes" ? module.quizFile : module.interviewFile),
    }));
}

export function buildMenuTree(
    modules: CurriculumModule[],
    byModuleId: Record<string, ModuleEntryLike | undefined>,
    topicPractice = false,
): MenuItem[] {
    return modules.map((module) => {
        const perTopic = topicPractice || module.topicPractice === true;
        const entry = byModuleId[module.id];
        const content = entry?.content ?? null;
        const hasContent = module.contentFile !== null;
        // Until the content file arrives, a topic may have sections; if it fails to load, it has none to show.
        const pending = hasContent && !content && entry?.status !== "failed";
        const base = { module, loading: false, soon: false };

        const lessons = module.lessons.map((lesson): MenuItem => {
            const topics = lesson.topics.map((topic): MenuItem => {
                const sections = content
                    ? childrenAt(findNode(content, topic.id), "section").map((section): MenuItem => {
                          const subsections = childrenAt(section, "subsection").map(
                              (subsection): MenuItem => ({
                                  ...base,
                                  id: subsection.id,
                                  title: subsection.title,
                                  level: "subsection",
                                  depth: 4,
                                  children: [],
                                  expandable: false,
                              }),
                          );

                          return {
                              ...base,
                              id: section.id,
                              title: section.title,
                              level: "section",
                              depth: 3,
                              children: subsections,
                              expandable: subsections.length > 0,
                          };
                      })
                    : [];

                // They wait for the sections they follow.
                const children = perTopic && !pending ? [...sections, ...practiceItems(module, topic.id, 3)] : sections;

                return {
                    ...base,
                    id: topic.id,
                    title: topic.title,
                    level: "topic",
                    depth: 2,
                    children,
                    expandable: pending || children.length > 0,
                    loading: pending,
                };
            });

            return {
                ...base,
                id: lesson.id,
                title: lesson.title,
                level: "lesson",
                depth: 1,
                children: topics,
                expandable: topics.length > 0,
            };
        });

        const children = perTopic ? lessons : [...lessons, ...practiceItems(module, module.id, 1)];

        return {
            ...base,
            id: module.id,
            title: module.title,
            level: "module",
            depth: 0,
            children,
            expandable: children.length > 0,
            soon: !hasContent || module.outlineOnly === true,
        };
    });
}

/** The items a reader can see right now, top to bottom; arrow keys move through this list. */
export function flattenVisible(items: MenuItem[], expanded: Record<string, boolean>): MenuItem[] {
    return items.flatMap((item) => [
        item,
        ...(item.expandable && expanded[item.id] ? flattenVisible(item.children, expanded) : []),
    ]);
}
