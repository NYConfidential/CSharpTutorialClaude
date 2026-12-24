import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

hljs.registerLanguage("csharp", csharp);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("json", json);
hljs.registerLanguage("css", css);
// TypeScript's grammar also reads JSX and plain JavaScript, so it serves every script language here.
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("yaml", yaml);

/** Content language names that map to another registered grammar. */
const ALIASES: Record<string, string> = {
    shell: "bash",
    ts: "typescript",
    tsx: "typescript",
    js: "typescript",
    jsx: "typescript",
    html: "xml",
};

/**
 * Returns the code as highlighted HTML, or null when the language has no grammar (the caller then shows plain text).
 * highlight.js escapes the code itself, so the result is safe to insert as HTML.
 */
export function highlightCode(code: string, language: string): string | null {
    const name = ALIASES[language] ?? language;
    if (!hljs.getLanguage(name)) {
        return null;
    }
    const lines = splitLines(hljs.highlight(code, { language: name, ignoreIllegals: true }).value);
    const wide = indentsWide(code);
    return lines.map((line, i) => codeLine(markEndComments(line), i < lines.length - 1, wide)).join("");
}

/**
 * Whether the code indents by four characters or more, as C# does, so that a narrow screen can show its indents at half
 * the size. Code with a line indented by two keeps its indents. The " *" lines of a block comment don't count.
 */
export function indentsWide(code: string): boolean {
    return !code.split("\n").some((line) => /^ {1,3}(?![\s*])/.test(line));
}

/**
 * Splits highlighted HTML into its lines, each with whole tags: a span that runs over a line break, as a block comment
 * or a verbatim string does, is closed at the end of the line and opened again on the next one.
 */
export function splitLines(html: string): string[] {
    const open: string[] = [];
    return html.split("\n").map((line) => {
        const start = open.join("");
        for (const match of line.matchAll(/<span\b[^>]*>|<\/span>/g)) {
            if (match[0] === "</span>") {
                open.pop();
            } else {
                open.push(match[0]);
            }
        }
        return start + line + "</span>".repeat(open.length);
    });
}

/**
 * One line of code in a .code-line span that carries its indent, in characters, so that App.css can start each piece
 * of a wrapped line a little to the right of the line's own indent. A <wbr> after each ".", "(", "," and a generic
 * type's "<" lets a long line wrap there, between names, rather than in the middle of one; it adds nothing to the text that is copied. The
 * line break is in a .code-eol span, which App.css hides where each line is a block of its own, except on a blank line,
 * so a copy has the code's blank lines and no others.
 *
 * A line can also wrap after the "=" before a value and before a closing tag. Where the code indents wide, the line is
 * marked .wide and its indent sits in a .code-indent span, which App.css narrows on a narrow screen; the spaces stay in
 * the text, so a copy keeps them.
 */
function codeLine(html: string, lineBreak: boolean, wide: boolean): string {
    const indent = /^ */.exec(stripTags(html))![0].length;

    // The text of a string is the program's own, so it gets no extra break points; a {…} inside an interpolated one does.
    const spans: string[] = [];

    const breakable = html.replace(/(<[^>]*>)|([^<]+)/g, (_, tag: string | undefined, text: string | undefined) => {
        if (tag?.startsWith("</")) {
            spans.pop();
        } else if (tag) {
            spans.push(/hljs-(string|tag|subst)/.exec(tag)?.[1] ?? "");
        }

        if (tag) {
            return tag;
        }
        if (spans.at(-1) === "string") {
            return text!;
        }

        const wrapped = text!.replace(/([.(,]|=(?=\{))(?=[^\s\d.(),;])/g, "$1<wbr>");
        // Between a generic type and its arguments, as in ISpanParsable<BigInteger>, but not inside a markup tag.
        return spans.includes("tag") ? wrapped : wrapped.replace(/(?<=\w|^)&lt;(?=\w|$)/g, "&lt;<wbr>");
    });

    const wrappable = breakable
        .replace(/=(?=<span class="hljs-string">)/g, "=<wbr>")
        // Not at the start of a line, where there is nothing to wrap away from.
        .replace(/(?<=[^\s>]|<\/span>)(?=<span class="hljs-tag">&lt;\/)/g, "<wbr>");

    const indented =
        wide && indent > 0 ? wrappable.replace(/^((?:<[^>]*>)*)( +)/, '$1<span class="code-indent">$2</span>') : wrappable;

    const blank = stripTags(html).trim() === "" ? " blank" : "";

    return `<span class="code-line${blank}${wide ? " wide" : ""}" style="--indent: ${indent}">${indented}${lineBreak ? '<span class="code-eol">\n</span>' : ""}</span>`;
}

const COMMENT_OPEN = '<span class="hljs-comment">//';

/**
 * Marks each "//" comment that ends a line of code, such as "// Output 1: …", so App.css can show it beside the code
 * or on the line below, at the code's indent, by Options > Code > Output comments. The spaces before the comment go in
 * a .comment-gap span, and a .comment-break span holds a line break and the indent; App.css shows one of the two. Both
 * sit in a .comment-end span whose data-length is the length of the whole line, comment and all, in characters, so the
 * page can tell which lines are too long for their box. Only output comments end a line: a comment that explains code
 * sits on its own line above it (scripts/move-comments.cs and validate-content.cjs see to that), and comments on a
 * line of their own, and block comments, are left alone.
 */
export function markEndComments(html: string): string {
    return html
        .split("\n")
        .map((line) => {
            const start = line.lastIndexOf(COMMENT_OPEN);
            if (start < 0 || !endsWithComment(line.slice(start))) {
                return line;
            }
            const before = line.slice(0, start);
            const code = before.trimEnd();
            const text = stripTags(code);
            if (text.trim() === "") {
                return line;
            }
            const gap = before.slice(code.length);
            const plain = stripTags(line);
            const indent = /^[ \t]*/.exec(plain)![0];
            // Each entity, such as &quot;, is one character on screen.
            const length = plain.replace(/&[^;]+;/g, "x").length;
            return (
                `${code}<span class="comment-end" data-length="${length}"><span class="comment-gap">${gap}</span>` +
                `<span class="comment-break">\n<span class="comment-indent">${indent}</span></span></span>${line.slice(start)}`
            );
        })
        .join("\n");
}

/** Whether the text, which starts with the comment's span, is that span alone, closed, and then only closing tags. */
function endsWithComment(rest: string): boolean {
    let depth = 0;
    let i = 0;
    for (const match of rest.matchAll(/<span\b[^>]*>|<\/span>/g)) {
        depth += match[0] === "</span>" ? -1 : 1;
        i = match.index + match[0].length;
        if (depth === 0) {
            break;
        }
    }
    return depth === 0 && /^(<\/span>)*$/.test(rest.slice(i));
}

function stripTags(html: string): string {
    return html.replace(/<[^>]*>/g, "");
}
