/**
 * Deep links to one example or quiz question, so a reader can come back to it from a Claude chat.
 *
 * A link is the app's own address with a hash such as "#/13.5.2.1.1-example-2" or "#/13.5.2.1.1-q1". The part after
 * "#/" is the id of the element on the lesson page; its leading dotted part ("13.5.2.1.1") is the subsection that holds it.
 */

const PREFIX = "#/";

/** The page element id of a subsection's numbered code example, counted from 1. */
export function exampleAnchorId(subsectionId: string, number: number): string {
    return `${subsectionId}-example-${number}`;
}

/** The page element id of a quiz question; its id ("13.5.2.1.1-q1") is already unique and stable. */
export function quizAnchorId(questionId: string): string {
    return questionId;
}

/** The full address that opens the app at this anchor, on whatever origin the app is served from now. */
export function deepLinkUrl(anchorId: string): string {
    const { origin, pathname, search } = window.location;
    return `${origin}${pathname}${search}${PREFIX}${anchorId}`;
}

export interface DeepLinkTarget {
    /** The element to scroll to, e.g. "13.5.2.1.1-example-2". */
    anchorId: string;
    /** The subsection (or other node) that holds it, e.g. "13.5.2.1.1". */
    nodeId: string;
}

/** Reads a deep link from a location hash; null when the hash isn't one. */
export function parseDeepLink(hash: string): DeepLinkTarget | null {
    if (!hash.startsWith(PREFIX)) {
        return null;
    }

    const anchorId = decodeURIComponent(hash.slice(PREFIX.length));
    const nodeId = /^\d+(?:\.\d+)+/.exec(anchorId)?.[0];

    return nodeId ? { anchorId, nodeId } : null;
}
