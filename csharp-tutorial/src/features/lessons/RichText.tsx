/**
 * Lesson prose uses a tiny markup: blank lines separate blocks, lines starting with "- " make a bulleted list,
 * lines starting with "1. " a numbered one, and **text** is bold. Everything else is shown as written.
 */

import { toBlocks } from "./richTextBlocks";
import type { ReactNode } from "react";

/** Renders one run of prose, bold or not, out of its paragraph or list item. */
type Run = (text: string, bold: boolean, block: string) => ReactNode;

/** Splitting on the captured markers leaves the bold runs at the odd positions. */
function inline(text: string, run: Run) {
    return text.split(/\*\*(.+?)\*\*/).map((part, i) => {
        const content = run(part, i % 2 === 1, text);
        return i % 2 === 0 ? <span key={i}>{content}</span> : <strong key={i}>{content}</strong>;
    });
}

/**
 * A plain function, not a component: it calls run for every piece of text in reading order while the caller renders,
 * so the caller can tell a first mention from a later one.
 */
export function richText(text: string, run: Run): ReactNode {
    return toBlocks(text).map(({ kind: Tag, lines }, i) =>
        Tag === "p" ? (
            <p key={i}>{inline(lines.join("\n"), run)}</p>
        ) : (
            <Tag key={i}>
                {lines.map((line, j) => (
                    <li key={j}>{inline(line, run)}</li>
                ))}
            </Tag>
        ),
    );
}
