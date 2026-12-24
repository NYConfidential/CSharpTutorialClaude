/**
 * Finds the cross-references written in tutorial prose, so the page can turn them into links. A reference is a badge
 * path: "M22", "M22.L3", "M2.L1.T3.S1.Ss2". scripts/check-refs.mjs fails on one written any other way.
 *
 * No imports: scripts/check-refs.mjs runs this file with Node to check every reference in the content.
 */

export interface Reference {
    /** The dotted ID it names, e.g. "22.3". */
    id: string;
    /** What the link says: the badge path. */
    text: string;
}

export type Piece = string | Reference;

const BADGES = ["M", "L", "T", "S", "Ss"];
const PATTERN = /(?<![\w.])M\d+(?:\.L\d+(?:\.T\d+(?:\.S\d+(?:\.Ss\d+)?)?)?)?(?!\w)/g;

export function badgePath(id: string): string {
    return id
        .split(".")
        .map((part, i) => `${BADGES[i]}${part}`)
        .join(".");
}

/** The text cut into plain runs and the references between them. */
export function parseRefs(text: string): Piece[] {
    const pieces: Piece[] = [];
    let end = 0;

    for (const match of text.matchAll(PATTERN)) {
        const found = match[0];
        pieces.push(text.slice(end, match.index));
        end = match.index + found.length;
        pieces.push({ id: found.match(/\d+/g)!.join("."), text: found });
    }

    pieces.push(text.slice(end));
    return pieces.filter((piece) => piece !== "");
}
