/**
 * Shape of a module content file in public/content/<tutorial>/lessons/, e.g. module-13.json.
 * The file is a tree: module → lesson → topic → section → subsection.
 * Only subsections carry teaching content; every other level groups its children.
 */

export type ContentLevel = "module" | "lesson" | "topic" | "section" | "subsection";

export type BranchLevel = Exclude<ContentLevel, "subsection">;

interface NodeBase {
    /** Dotted, stable ID that shows the node's place, e.g. "13.1.1.1.1". Links depend on it. */
    id: string;
    title: string;
    /** ID of the enclosing node; null only for the module root. */
    parentId: string | null;
}

export interface BranchNode extends NodeBase {
    level: BranchLevel;
    /** A lesson's goal, one sentence shown on its overview page. */
    goal?: string;
    children: ContentNode[];
}

export interface CodeExample {
    title: string;
    /** "csharp" in most of the C# tutorial; "text" for a prompt or plain output. */
    language: string;
    code: string;
    expectedOutput?: string;
    runnable?: boolean;
}

export interface Exercise {
    prompt: string;
    starterCode: string;
    hints: string[];
}

export interface QuizQuestion {
    /** Stable ID, e.g. "13.1.1.1.1-q1". Answers are saved by it. */
    id: string;
    question: string;
    options: string[];
    /** Index into options of the correct answer. */
    answerIndex: number;
    explanation?: string;
}

export interface Source {
    name: string;
    url: string;
    license: string;
}

export interface SubsectionNode extends NodeBase {
    level: "subsection";
    /** A senior engineer likely knows this: the page shows a "Skip if you know this" tag by its heading. */
    basic?: boolean;
    explanation: string;
    codeExamples: CodeExample[];
    pitfalls: string[];
    exercise: Exercise;
    quiz: QuizQuestion[];
    sources: Source[];
}

export type ContentNode = BranchNode | SubsectionNode;

/** The root of a module content file. */
export interface ModuleContent extends BranchNode {
    level: "module";
    parentId: null;
}

export function isSubsection(node: ContentNode): node is SubsectionNode {
    return node.level === "subsection";
}
