import { type ContentNode, isSubsection, type SubsectionNode } from "../../types/lesson";
import { toBlocks } from "../lessons/richTextBlocks";

/** Long utterances are cut off by some voices, so the text is read a sentence or so at a time. */
const MAX_LENGTH = 200;

/** Drops bold markers and words the symbols that voices skip or read badly. */
function speakable(text: string): string {
    let spoken = text.replace(/\*\*|`/g, "");

    // List<Shape> is read "List of Shape"; the loop reaches nested ones.
    for (let previous = ""; previous !== spoken;) {
        previous = spoken;
        spoken = spoken.replace(/(\w)<([\w?[\] ,.]+)>/g, "$1 of $2");
    }

    return spoken
        .replace(/<\/?([A-Za-z][\w.]*)\s*\/?>/g, "$1")
        .replace(/===/g, " triple equals ")
        .replace(/!==/g, " not triple equals ")
        .replace(/=>/g, " arrow ")
        .replace(/==/g, " equals equals ")
        .replace(/!=/g, " not equals ")
        .replace(/\s+/g, " ")
        .trim();
}

/** Splits after sentence ends, then at the last comma or space that keeps a piece short enough. */
function chunks(text: string): string[] {
    return text.split(/(?<=[.!?])\s+/).flatMap((sentence) => {
        const pieces: string[] = [];
        let rest = sentence;

        while (rest.length > MAX_LENGTH) {
            const head = rest.slice(0, MAX_LENGTH);
            const comma = head.lastIndexOf(", ");
            const cut = comma > 0 ? comma + 1 : head.lastIndexOf(" ");
            const at = cut > 0 ? cut : MAX_LENGTH;
            pieces.push(rest.slice(0, at));
            rest = rest.slice(at).trim();
        }

        return rest ? [...pieces, rest] : pieces;
    });
}

/** Ends a heading or list item with a full stop, so the voice pauses after it. */
const sentence = (text: string) => (/[.!?:,;]["')]*$/.test(text) ? text : `${text}.`);

/**
 * What Listen reads for a subsection: its title, its explanation and its pitfalls. Code examples, their output and the
 * exercise are left out.
 */
export function subsectionSpeech(node: SubsectionNode): string[] {
    const explanation = toBlocks(node.explanation).flatMap(({ kind, lines }) => {
        if (kind === "p") {
            return [lines.join(" ")];
        }

        return lines.map((line, i) => sentence(kind === "ol" ? `${i + 1}, ${line}` : line));
    });

    const pitfalls = node.pitfalls.length > 0 ? ["Pitfalls.", ...node.pitfalls.map(sentence)] : [];

    return [sentence(node.title), ...explanation, ...pitfalls].flatMap((text) => chunks(speakable(text)));
}

/** The subsections under a topic that have something to read, in page order. */
export function readableSubsections(node: ContentNode): SubsectionNode[] {
    if (isSubsection(node)) {
        return node.explanation.trim() ? [node] : [];
    }

    return node.children.flatMap(readableSubsections);
}
