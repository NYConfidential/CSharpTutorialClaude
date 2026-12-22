/**
 * Builds the contents menu: module → lesson → topic → section → subsection.
 * After its lessons, every module lists its Quizzes and Interview Questions pages.
 * Modules, lessons and topics come from curriculum.json; sections and subsections come from the module's content file,
 * which is fetched when the menu first opens that module.
 */

import { type AssessmentKind, assessmentNodeId } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import type { ContentNode, ModuleContent } from "../../types/lesson";
import { findNode } from "../lessons/lessonsSlice";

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
    /** A module, or a module's quizzes or interview questions, that hasn't been written yet. */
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

export function buildMenuTree(modules: CurriculumModule[], byModuleId: Record<string, ModuleEntryLike | undefined>): MenuItem[] {
    return modules.map((module) => {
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
                          const subsections = childrenAt(section, "subsection").map((subsection): MenuItem => ({
                              ...base,
                              id: subsection.id,
                              title: subsection.title,
                              level: "subsection",
                              depth: 4,
                              children: [],
                              expandable: false,
                          }));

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

                return {
                    ...base,
                    id: topic.id,
                    title: topic.title,
                    level: "topic",
                    depth: 2,
                    children: sections,
                    expandable: content ? sections.length > 0 : pending,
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

        const assessments = (["quizzes", "interview"] as const).map((kind): MenuItem => ({
            ...base,
            id: assessmentNodeId(module.id, kind),
            title: kind === "quizzes" ? "Quizzes" : "Interview Questions",
            level: kind,
            depth: 1,
            children: [],
            expandable: false,
            soon: !(kind === "quizzes" ? module.quizFile : module.interviewFile),
        }));

        const children = [...lessons, ...assessments];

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
