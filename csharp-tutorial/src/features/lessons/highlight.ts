import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import csharp from "highlight.js/lib/languages/csharp";
import json from "highlight.js/lib/languages/json";
import xml from "highlight.js/lib/languages/xml";

hljs.registerLanguage("csharp", csharp);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("json", json);

/** Content language names that map to another registered grammar. */
const ALIASES: Record<string, string> = { shell: "bash" };

/**
 * Returns the code as highlighted HTML, or null when the language has no grammar (the caller then shows plain text).
 * highlight.js escapes the code itself, so the result is safe to insert as HTML.
 */
export function highlightCode(code: string, language: string): string | null {
    const name = ALIASES[language] ?? language;
    if (!hljs.getLanguage(name)) {
        return null;
    }
    return markEndComments(hljs.highlight(code, { language: name, ignoreIllegals: true }).value);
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
                `<span class="comment-break">\n${indent}</span></span>${line.slice(start)}`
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
