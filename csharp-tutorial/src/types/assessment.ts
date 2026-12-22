/**
 * Shapes of a module's interview-preparation files, which sit beside its lesson file:
 *   public/content/<tutorial>/quizzes/module-NN.json    → QuizFile
 *   public/content/<tutorial>/interview/module-NN.json  → InterviewFile
 * curriculum.json points each module at them with quizFile and interviewFile.
 *
 * A tutorial marked topicPractice in tutorials.json shows each topic's own quiz and interview questions at the end of
 * the topic's page: every quiz and question then names its topic with topicId. Otherwise a module has one Quizzes and one
 * Interview Questions page.
 * docs/CONTENT-GUIDE.md explains how to write them; npm run validate:content checks them.
 */

import type { CodeExample, Source } from "./lesson";

/**
 * single: one right option, shown as radios. multiple: one or more right options, shown as checkboxes; the reader must
 * pick exactly the right set. trueFalse: options are ["True", "False"]. output: "what does this print?", with the
 * program in code and one right option.
 * bug: "spot the bug", with the faulty code in code and one right option.
 */
export type QuestionKind = "single" | "multiple" | "trueFalse" | "output" | "bug";

export interface AssessmentQuestion {
    /** Stable ID, e.g. "13-quiz-2-q4". Never reuse or renumber one: scores are saved by quiz ID. */
    id: string;
    kind: QuestionKind;
    prompt: string;
    /** Code shown under the prompt; required for kinds "output" and "bug". */
    code?: string;
    /** The code's language, e.g. "sql"; the tutorial's codeLanguage when left out. */
    language?: string;
    options: string[];
    /** Indices into options of every right answer: exactly one, except for kind "multiple". */
    correct: number[];
    /** Why the right answer is right and the tempting wrong ones are wrong. */
    explanation: string;
    /** Lesson, topic, section or subsection IDs of the module to review, e.g. ["13.2.3"]. */
    relatedIds: string[];
}

export interface Quiz {
    /** Stable ID, e.g. "13-quiz-2". The best score is saved by it. */
    id: string;
    /** The topic whose page shows the quiz, e.g. "2.1.1"; only in a tutorial with topicPractice. */
    topicId?: string;
    title: string;
    /** One sentence on what the quiz covers. */
    description: string;
    questions: AssessmentQuestion[];
}

export interface QuizFile {
    /** The module's ID in curriculum.json, e.g. "13". */
    moduleId: string;
    quizzes: Quiz[];
    sources: Source[];
}

export interface InterviewFollowUp {
    question: string;
    answer: string;
}

export interface InterviewQuestion {
    /** Stable ID, e.g. "13-iq-4". The reader's self-rating is saved by it. */
    id: string;
    /** The topic whose page shows the question; only in a tutorial with topicPractice. */
    topicId?: string;
    question: string;
    /** The model answer a strong senior candidate would give. Paragraphs are separated by blank lines. */
    answer: string;
    /** What the interviewer listens for. */
    keyPoints: string[];
    /** Optional code that backs the answer; it is shown like a lesson example. */
    code?: CodeExample;
    followUps: InterviewFollowUp[];
    relatedIds: string[];
}

export interface InterviewFile {
    moduleId: string;
    questions: InterviewQuestion[];
    sources: Source[];
}

/** The two kinds of interview preparation a module or a topic has. */
export type AssessmentKind = "quizzes" | "interview";

/**
 * The contents-menu ID of a module's page, e.g. "13.quizzes", which hangs under the module like a lesson, or of a
 * topic's part of its page, e.g. "2.1.1.quizzes", which hangs under the topic after its sections.
 */
export function assessmentNodeId(ownerId: string, kind: AssessmentKind): string {
    return `${ownerId}.${kind}`;
}

/** The kind of page a menu ID such as "13.interview" names, or null for a lesson, topic or section ID. */
export function assessmentKindOf(id: string): AssessmentKind | null {
    const last = id.slice(id.lastIndexOf(".") + 1);
    return last === "quizzes" || last === "interview" ? last : null;
}
