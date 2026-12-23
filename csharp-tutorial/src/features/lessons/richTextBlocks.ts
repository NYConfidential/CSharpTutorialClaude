/** The blocks of a lesson's tiny markup, which RichText describes and Listen reads aloud. */

interface Block {
    kind: "p" | "ul" | "ol";
    lines: string[];
}

const BULLET = /^- /;
const NUMBER = /^\d+\. /;

/** A list may follow its lead-in line directly, so a block is split wherever the kind of line changes. */
export function toBlocks(text: string): Block[] {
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
