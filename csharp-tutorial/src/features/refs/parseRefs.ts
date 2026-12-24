/**
 * Finds the cross-references written in tutorial prose, so the page can turn them into links. Two forms are read:
 * badge paths ("M22", "M22.L3", "M2.L1.T3.S1.Ss2", also joined by spaces) and numbers after the level's name
 * ("module 7", "lesson 13.7", "topic 2.4.3", "lessons 3.1 and 3.2"). A number with no level name before it is left
 * alone, as it can't be told from a version number.
 *
 * No imports: scripts/check-refs.mjs runs this file with Node to check every reference in the content.
 */

export interface Reference {
    /** The dotted ID it names, e.g. "22.3". */
    id: string;
    /** What the link says: the badge path, or the reader's own words for a module ("module 7"). */
    text: string;
}

export type Piece = string | Reference;

const BADGES = ["M", "L", "T", "S", "Ss"];
const LEVELS = ["module", "lesson", "topic", "section", "subsection"];

const JOIN = String.raw`(?:\.| | › | > )`;
const BADGE = String.raw`(?<![\w.])M\d+(?:${JOIN}L\d+(?:${JOIN}T\d+(?:${JOIN}S\d+(?:${JOIN}Ss\d+)?)?)?)?(?!\w)`;
const NUMBER = String.raw`\d+(?:\.\d+)*`;
const WORDED = String.raw`\b(?:[Mm]odule|[Ll]esson|[Tt]opic|[Ss]ection|[Ss]ubsection)s? ${NUMBER}(?:(?:, | and | or | to )${NUMBER})*`;
const PATTERN = new RegExp(`${BADGE}|${WORDED}`, "g");

export function badgePath(id: string): string {
    return id
        .split(".")
        .map((part, i) => `${BADGES[i]}${part}`)
        .join(".");
}

/** The references of a phrase such as "lessons 3.1 and 3.2", with the words between them. */
function worded(phrase: string): Piece[] {
    const [word] = phrase.split(" ");
    const plural = /s$/.test(word);
    const depth = LEVELS.indexOf(word.toLowerCase().replace(/s$/, "")) + 1;
    const pieces: Piece[] = [];
    const parts = phrase.slice(word.length + 1).split(/(, | and | or | to )/);
    let listed = true;

    parts.forEach((part, i) => {
        if (i % 2 === 1) {
            pieces.push(part);
            return;
        }

        // Only a plural names a list: after "module 6", a later number is something else.
        listed &&= i === 0 || plural;

        if (!listed || part.split(".").length !== depth) {
            pieces.push(part);
        } else if (depth > 1) {
            pieces.push({ id: part, text: badgePath(part) });
        } else {
            pieces.push({ id: part, text: i === 0 ? `${word} ${part}` : part });
        }
    });

    // The level's name stays as words before the badge path, or becomes part of a module's link.
    const first = pieces[0];
    return typeof first !== "string" && depth === 1 ? pieces : [`${word} `, ...pieces];
}

/** The text cut into plain runs and the references between them. */
export function parseRefs(text: string): Piece[] {
    const pieces: Piece[] = [];
    let end = 0;

    for (const match of text.matchAll(PATTERN)) {
        const found = match[0];
        pieces.push(text.slice(end, match.index));
        end = match.index + found.length;

        if (/^M\d/.test(found)) {
            const id = found.match(/\d+/g)!.join(".");
            pieces.push({ id, text: badgePath(id) });
        } else {
            pieces.push(...worded(found));
        }
    }

    pieces.push(text.slice(end));
    return pieces.filter((piece) => piece !== "");
}
