/**
 * Lesson prose uses a tiny markup: blank lines separate blocks, lines starting with "- " make a bulleted list,
 * lines starting with "1. " a numbered one, and **text** is bold. Everything else is shown as written.
 */

interface Block {
    kind: "p" | "ul" | "ol";
    lines: string[];
}

const BULLET = /^- /;
const NUMBER = /^\d+\. /;

/** A list may follow its lead-in line directly, so a block is split wherever the kind of line changes. */
function toBlocks(text: string): Block[] {
    return text
        .trim()
        .split(/\n{2,}/)
        .flatMap((chunk) => {
            const blocks: Block[] = [];

            for (const line of chunk.split("\n")) {
                const kind = BULLET.test(line) ? "ul" : NUMBER.test(line) ? "ol" : "p";
                const content = line.replace(kind === "ul" ? BULLET : kind === "ol" ? NUMBER : "", "");
                const last = blocks.at(-1);

                if (last?.kind === kind) {
                    last.lines.push(content);
                } else {
                    blocks.push({ kind, lines: [content] });
                }
            }

            return blocks;
        });
}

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
