/**
 * Lesson prose uses a tiny markup: blank lines separate blocks, lines starting with "- " make a bulleted list,
 * lines starting with "1. " a numbered one, and **text** is bold. Everything else is shown as written.
 */

import { toBlocks } from "./richTextBlocks";

/** Splitting on the captured markers leaves the bold runs at the odd positions. */
function inline(text: string) {
    return text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}

export function RichText({ text }: { text: string }) {
    return toBlocks(text).map(({ kind: Tag, lines }, i) =>
        Tag === "p" ? (
            <p key={i}>{inline(lines.join("\n"))}</p>
        ) : (
            <Tag key={i}>
                {lines.map((line, j) => (
                    <li key={j}>{inline(line)}</li>
                ))}
            </Tag>
        ),
    );
}
