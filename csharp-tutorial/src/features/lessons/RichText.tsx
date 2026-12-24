/**
 * Lesson prose uses a tiny markup: blank lines separate blocks, lines starting with "- " make a bulleted list,
 * lines starting with "1. " a numbered one, and **text** is bold. Everything else is shown as written.
 */

import { RefText } from "../refs/RefText";
import { toBlocks } from "./richTextBlocks";
import type { ReactNode } from "react";

/** Splitting on the captured markers leaves the bold runs at the odd positions. */
function inline(text: string, link?: Link) {
    return text.split(/\*\*(.+?)\*\*/).map((part, i) => {
        if (i % 2 === 0) {
            return <RefText key={i} text={part} />;
        }
        return (
            link?.(part, i) ?? (
                <strong key={i}>
                    <RefText text={part} />
                </strong>
            )
        );
    });
}

/** Turns a bold run into a link; null leaves it bold. */
type Link = (bold: string, key: number) => ReactNode;

export function RichText({ text, link }: { text: string; link?: Link }) {
    return toBlocks(text).map(({ kind: Tag, lines }, i) =>
        Tag === "p" ? (
            <p key={i}>{inline(lines.join("\n"), link)}</p>
        ) : (
            <Tag key={i}>
                {lines.map((line, j) => (
                    <li key={j}>{inline(line, link)}</li>
                ))}
            </Tag>
        ),
    );
}
