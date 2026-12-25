import type { SearchOptions } from "./searchSlice";

export const MIN_LENGTH = 2;

/** Finds a query in a text. */
export interface Matcher {
    test: (text: string) => boolean;
    /** The parts of a text that match, as [start, end] pairs in order, for highlighting. */
    ranges: (text: string) => [number, number][];
}

/** A letter, digit or underscore on either side would make the match part of a longer word. */
const WORD = String.raw`[\p{L}\p{N}_]`;

function escape(word: string): string {
    return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The pattern a match of the query must fit; with "any word", one for each word. */
function patterns(query: string, options: SearchOptions): string[] {
    if (options.regex) {
        return [query];
    }

    const words = query.split(/\s+/).map(escape);

    if (options.match === "phrase") {
        return [words.join(String.raw`\s+`)];
    }

    // One-letter words would match nearly everything, so they are left out when there are longer ones.
    const long = words.filter((word) => word.replace(/\\/g, "").length >= MIN_LENGTH);
    return long.length ? long : words;
}

/**
 * The matcher for what is typed, or null while it is too short to search for. Throws a SyntaxError for a regular
 * expression that isn't one.
 */
export function buildMatcher(typed: string, options: SearchOptions): Matcher | null {
    const query = typed.trim();

    if (query.length < MIN_LENGTH) {
        return null;
    }

    let source = patterns(query, options)
        .map((pattern) => `(?:${pattern})`)
        .join("|");

    if (options.wholeWord) {
        source = `(?<!${WORD})(?:${source})(?!${WORD})`;
    }

    const flags = `${options.matchCase ? "" : "i"}${options.wholeWord ? "u" : ""}`;
    // The "u" flag, which the word boundaries need, refuses escapes that are harmless without it.
    const first = new RegExp(source, flags);
    const every = new RegExp(source, `${flags}g`);

    return {
        test: (text) => first.test(text),
        ranges: (text) =>
            [...text.matchAll(every)]
                .filter((match) => match[0].length > 0)
                .map((match) => [match.index, match.index + match[0].length]),
    };
}
