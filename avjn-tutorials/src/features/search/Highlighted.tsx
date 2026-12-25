import type { Matcher } from "./matcher";
import type { ReactNode } from "react";

/** A menu title with the parts that match marked. */
export function Highlighted({ text, matcher }: { text: string; matcher: Matcher }) {
    const pieces: ReactNode[] = [];
    let end = 0;

    for (const [from, to] of matcher.ranges(text)) {
        pieces.push(text.slice(end, from), <mark key={from}>{text.slice(from, to)}</mark>);
        end = to;
    }

    pieces.push(text.slice(end));
    return pieces;
}
