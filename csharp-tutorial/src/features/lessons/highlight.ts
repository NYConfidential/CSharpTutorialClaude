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
    return hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
}
