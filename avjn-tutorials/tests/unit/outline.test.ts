/** The outline rules of docs/tutorial-rules.json, checked against every tutorial's real content. */
import { levelLabel, levelPath } from "../../src/features/curriculum/levelLabels";
import { buildMenuTree, type MenuItem } from "../../src/features/curriculum/menuTree";
import type { ContentNode } from "../../src/types/lesson";
import { readCurriculum, readModule, TUTORIAL_IDS } from "../outlines";
import { describe, expect, it } from "vitest";

const LEVELS = ["module", "lesson", "topic", "section", "subsection"] as const;

/** Every node of a content tree with its parent. */
function walk(node: ContentNode, parent: ContentNode | null = null): [ContentNode, ContentNode | null][] {
    const children = node.level === "subsection" ? [] : node.children;
    return [[node, parent], ...children.flatMap((child) => walk(child, node))];
}

describe.each(TUTORIAL_IDS)("%s outline", (tutorialId) => {
    const { modules } = readCurriculum(tutorialId);
    const written = modules.filter((module) => module.contentFile !== null);
    const nodes = written.flatMap((module) => walk(readModule(tutorialId, module.contentFile!)));

    it("has IDs that are unique", () => {
        const outline = modules.flatMap((m) => [m.id, ...m.lessons.flatMap((l) => [l.id, ...l.topics.map((t) => t.id)])]);
        const content = nodes.map(([node]) => node.id);
        expect(content.length).toBeGreaterThan(0);
        expect(outline.length).toBe(new Set(outline).size);
        expect(content.length).toBe(new Set(content).size);
    });

    it("has IDs that start with the parent's ID", () => {
        const wrong = nodes.filter(([node, parent]) => {
            if (!parent) {
                return node.parentId !== null || node.id.includes(".");
            }

            const own = node.id.slice(parent.id.length + 1);
            return node.parentId !== parent.id || !node.id.startsWith(`${parent.id}.`) || !/^[1-9]\d*$/.test(own);
        });

        expect(wrong.map(([node]) => node.id)).toEqual([]);
    });

    it("nests all five levels in order, skipping none", () => {
        const wrong = nodes.filter(
            ([node]) =>
                node.level !== LEVELS[node.id.split(".").length - 1] ||
                (node.level !== "subsection" && node.children.length === 0),
        );

        expect(wrong.map(([node]) => `${node.id} (${node.level})`)).toEqual([]);
    });

    it("matches the content files to the outline's lessons and topics", () => {
        for (const module of written) {
            const tree = walk(readModule(tutorialId, module.contentFile!)).map(([node]) => node);
            const inContent = tree.filter((n) => n.level === "lesson" || n.level === "topic").map((n) => n.id);
            const inOutline = module.lessons.flatMap((lesson) => [lesson.id, ...lesson.topics.map((topic) => topic.id)]);
            expect(inContent.sort(), `module ${module.id}`).toEqual(inOutline.sort());
        }
    });

    it("labels every menu item M, L, T, S or Ss, a subsection with its section's number", () => {
        const byModuleId = Object.fromEntries(
            written.map((m) => [m.id, { status: "succeeded", content: readModule(tutorialId, m.contentFile!) }]),
        );

        const flat = (items: MenuItem[]): MenuItem[] => items.flatMap((item) => [item, ...flat(item.children)]);
        const items = flat(buildMenuTree(modules, byModuleId, true));
        const patterns = [/^M\d+$/, /^L\d+$/, /^T\d+$/, /^S\d+$/, /^Ss\d+\.\d+$/];

        for (const item of items.filter((i) => i.level !== "quizzes" && i.level !== "interview")) {
            expect(levelLabel(item.id), item.id).toMatch(patterns[item.depth]);
            expect(levelPath(item.id), item.id).not.toMatch(/SS|ss/);
        }
    });
});
