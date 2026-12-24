/**
 * What a search looks through, listed under the menu item that shows it. It is built from the menu tree itself, so
 * the search and the menu can't disagree.
 */

import { type AssessmentKind, assessmentNodeId, type InterviewFile, type QuizFile } from "../../types/assessment";
import { type ContentNode, isSubsection, type ModuleContent, type SubsectionNode } from "../../types/lesson";
import { hasTopicPractice } from "../assessments/hasTopicPractice";
import type { MenuItem } from "../curriculum/menuTree";
import { assessmentAnchorPath, exampleAnchorId } from "../discuss/deepLinks";

/** Where in an item a match is, from the most telling to the least. */
export const FIELDS = ["title", "text", "type", "code", "quizzes", "interview"] as const;
export type Field = (typeof FIELDS)[number];

export interface Passage {
    field: Field;
    text: string;
    /** The deep-link path of the exact place, when it is more exact than the item's heading. */
    anchor?: string;
}

/** Bold marks and backticks aren't on the page, so they don't get in the way of a phrase. */
function plain(...texts: (string | undefined)[]): string {
    return texts
        .filter(Boolean)
        .join("\n")
        .replace(/\*\*|`/g, "");
}

function subsectionPassages(node: SubsectionNode, quickQuiz: boolean): Passage[] {
    const passages: Passage[] = [
        { field: "text", text: plain(node.explanation, ...node.pitfalls, node.exercise.prompt, ...node.exercise.hints) },
        { field: "type", text: (node.declarations ?? []).map((d) => `${d.type}\n${d.code}`).join("\n") },
    ];

    node.codeExamples.forEach((example, i) => {
        passages.push({
            field: "code",
            text: [example.title, example.code, example.expectedOutput].filter(Boolean).join("\n"),
            anchor: exampleAnchorId(node.id, i + 1),
        });
    });
    passages.push({ field: "code", text: node.exercise.starterCode });

    if (quickQuiz) {
        for (const q of node.quiz) {
            passages.push({ field: "quizzes", text: plain(q.question, ...q.options, q.explanation), anchor: q.id });
        }
    }

    return passages.filter((passage) => passage.text !== "");
}

/** The lesson text, type definitions and code of one module, by menu item. */
function contentPassages(content: ModuleContent, quickQuiz: boolean, into: Map<string, Passage[]>) {
    function visit(node: ContentNode) {
        if (isSubsection(node)) {
            into.set(node.id, subsectionPassages(node, quickQuiz));
            return;
        }

        if (node.goal) {
            into.set(node.id, [{ field: "text", text: plain(node.goal) }]);
        }

        node.children.forEach(visit);
    }

    visit(content);
}

function add(into: Map<string, Passage[]>, id: string, passage: Passage) {
    const list = into.get(id);

    if (list) {
        list.push(passage);
    } else {
        into.set(id, [passage]);
    }
}

/**
 * A module's quizzes or interview questions, under the topic's Q or IQ item where topics have their own, else under
 * the module's page.
 */
function practicePassages(moduleId: string, kind: AssessmentKind, data: QuizFile | InterviewFile, into: Map<string, Passage[]>) {
    function push(topicId: string | undefined, questionId: string, parts: (string | undefined)[], code?: string) {
        const owner = topicId ?? moduleId;
        const id = assessmentNodeId(owner, kind);
        const anchor = assessmentAnchorPath(owner, kind, questionId);
        add(into, id, { field: kind, text: plain(...parts), anchor });

        if (code) {
            add(into, id, { field: "code", text: code, anchor });
        }
    }

    if ("quizzes" in data) {
        for (const quiz of data.quizzes) {
            for (const q of quiz.questions) {
                push(quiz.topicId, q.id, [q.prompt, ...q.options, q.explanation], q.code);
            }
        }
    } else {
        for (const q of data.questions) {
            const followUps = q.followUps.flatMap((f) => [f.question, f.answer]);
            push(q.topicId, q.id, [q.question, q.answer, ...q.keyPoints, ...followUps], q.code?.code);
        }
    }
}

// A module's content and files never change once loaded, so each is read through only once.
const cache = new WeakMap<object, Map<string, Passage[]>>();

function cached(key: object, build: (into: Map<string, Passage[]>) => void): Map<string, Passage[]> {
    let passages = cache.get(key);

    if (!passages) {
        passages = new Map();
        build(passages);
        cache.set(key, passages);
    }

    return passages;
}

export interface Sources {
    content: Record<string, { content: ModuleContent | null } | undefined>;
    files: Record<string, { data: QuizFile | InterviewFile | null } | undefined>;
}

/** Everything besides the titles, by menu item, for the modules of this menu. */
export function indexPassages(items: MenuItem[], sources: Sources): Map<string, Passage[]>[] {
    return items.flatMap(({ module }) => {
        const maps: Map<string, Passage[]>[] = [];
        const content = sources.content[module.id]?.content;

        if (content) {
            maps.push(cached(content, (into) => contentPassages(content, !hasTopicPractice(module), into)));
        }

        for (const [kind, file] of [
            ["quizzes", module.quizFile],
            ["interview", module.interviewFile],
        ] as const) {
            const data = file ? sources.files[file]?.data : null;

            if (data) {
                maps.push(cached(data, (into) => practicePassages(module.id, kind, data, into)));
            }
        }

        return maps;
    });
}
