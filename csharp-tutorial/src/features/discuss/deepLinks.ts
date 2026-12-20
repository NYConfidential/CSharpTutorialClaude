/**
 * Deep links to one example or question, so a reader can come back to it from a Claude chat.
 *
 * A link is the app's own address with a hash. On a lesson page the hash is "#/" and the page element's id, such as
 * "#/13.5.2.1.1-example-2" or "#/13.5.2.1.1-q1"; its leading dotted part ("13.5.2.1.1") is the subsection that holds it.
 * On a module's Quizzes or Interview Questions page the hash names the page, then the question's id, such as
 * "#/13.quizzes/13-quiz-2-q4" or "#/13.interview/13-iq-4". The same addresses name each place in the browser's history,
 * so a page alone ("#/13.quizzes"), a quiz ("#/13.quizzes/13-quiz-2"), a lesson ("#/13.5") or a section
 * ("#/13.5.2.1") are links too.
 */

import { type AssessmentKind, assessmentKindOf } from "../../types/assessment";

const PREFIX = "#/";

/** The page element id of a subsection's numbered code example, counted from 1. */
export function exampleAnchorId(subsectionId: string, number: number): string {
    return `${subsectionId}-example-${number}`;
}

/** The page element id of a quiz question; its id ("13.5.2.1.1-q1") is already unique and stable. */
export function quizAnchorId(questionId: string): string {
    return questionId;
}

/**
 * The deep-link path of a question on a module's Quizzes or Interview Questions page, e.g. "13.quizzes/13-quiz-2-q4".
 * On the page the question's element id is its own id, which content IDs keep unique and stable.
 */
export function assessmentAnchorPath(moduleId: string, kind: AssessmentKind, questionId: string): string {
    return `${moduleId}.${kind}/${questionId}`;
}

/** The full address that opens the app at this anchor, on whatever origin the app is served from now. */
export function deepLinkUrl(anchorId: string): string {
    const { origin, pathname, search } = window.location;
    return `${origin}${pathname}${search}${PREFIX}${anchorId}`;
}

export interface LessonDeepLink {
    page: "lesson";
    /** The element to scroll to, e.g. "13.5.2.1.1-example-2". */
    anchorId: string;
    /** The subsection (or other node) that holds it, e.g. "13.5.2.1.1". */
    nodeId: string;
}

export interface AssessmentDeepLink {
    page: "assessment";
    moduleId: string;
    kind: AssessmentKind;
    /** The quiz to open or question to scroll to, e.g. "13-quiz-2-q4", which is also its element id; null for the page. */
    anchorId: string | null;
}

export type DeepLinkTarget = LessonDeepLink | AssessmentDeepLink;

/** Reads a deep link from a location hash; null when the hash isn't one. */
export function parseDeepLink(hash: string): DeepLinkTarget | null {
    if (!hash.startsWith(PREFIX)) {
        return null;
    }

    let path: string;

    try {
        path = decodeURIComponent(hash.slice(PREFIX.length));
    } catch {
        return null;
    }

    const assessment = /^(\d+\.[a-z]+)(?:\/(.+))?$/.exec(path);

    if (assessment) {
        const [, pageId, anchorId] = assessment;
        const kind = assessmentKindOf(pageId);
        return kind ? { page: "assessment", moduleId: pageId.split(".")[0], kind, anchorId: anchorId ?? null } : null;
    }

    const nodeId = /^\d+(?:\.\d+)+/.exec(path)?.[0];
    return nodeId ? { page: "lesson", anchorId: path, nodeId } : null;
}

/**
 * Scrolls to the element a deep link opened and rings it briefly so the eye finds it; returns a cleanup. The scroll
 * waits a frame, so it comes after anything the page's own effects scroll to as it opens, such as a quiz's title.
 */
export function showDeepLinkTarget(target: HTMLElement): () => void {
    const frame = window.requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    target.classList.add("deep-link-target");
    const timer = window.setTimeout(() => target.classList.remove("deep-link-target"), 3000);

    return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        target.classList.remove("deep-link-target");
    };
}
