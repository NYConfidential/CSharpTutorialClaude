/**
 * Finds where a subsection's prose first names each of the topic's types, so the page can link that mention to the
 * type's definition. A generic type is found in all its forms: IEnumerable, IEnumerable<T>, IEnumerable<string>.
 */

import type { TypeDeclaration } from "../../types/lesson";
import { typeNamed } from "./topicTypes";

export interface Mention {
    start: number;
    end: number;
    declaration: TypeDeclaration;
}

function escape(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Past the type arguments that start here; the same place when there are none. */
function afterArguments(text: string, from: number): number {
    let depth = 0;

    for (let i = from; i < text.length; i++) {
        if (text[i] === "<") {
            depth++;
        } else if (depth === 0) {
            break;
        } else if (text[i] === ">" && --depth === 0) {
            return i + 1;
        }
    }

    return from;
}

/**
 * Whether these letters name the type here, or are only an English word: "string" and "cache" must be bold or written
 * as code, and "Task" or "Type" may open a sentence without meaning the type.
 */
function namesType(name: string, before: string, rest: string): boolean {
    if ((before.endsWith("**") && /^(<[^*]*>)?\*\*/.test(rest)) || /^([<(]|\.[A-Za-z])/.test(rest)) {
        return true;
    }

    if (/^[a-z]+$/.test(name)) {
        return /^ (hook|API|function)\b/.test(rest);
    }

    if (name === "JSON" || name === "URL") {
        return before.endsWith("new ");
    }

    // Part of a hyphenated name, such as the Access-Control-Request-Method header.
    if ((/\w-$/.test(before) && /^[A-Z]/.test(name)) || /^-[A-Z]/.test(rest)) {
        return false;
    }

    // "Module 7" is a place in the tutorial, not a type.
    return !/^[A-Z][a-z]+$/.test(name) || !(/(^|[.!?:]\s+|\n\s*(- |\d+\. )?|\*\*)$/.test(before) || /^ \d/.test(rest));
}

/** The first mention in this text of each type that isn't in seen yet, in the order written; adds them to seen. */
export function typeMentions(text: string, declarations: TypeDeclaration[], seen: Set<TypeDeclaration>): Mention[] {
    const names = [...new Set(declarations.map((d) => d.type.replace(/<.*>$/, "")))];

    if (names.length === 0) {
        return [];
    }

    // Longest first, so "Intl.NumberFormat" isn't read as a shorter name.
    const pattern = new RegExp(
        `(?<![\\w$.])((?:(?:System|Microsoft)(?:\\.[A-Z]\\w*)*\\.)?)(${names
            .sort((a, b) => b.length - a.length)
            .map(escape)
            .join("|")})(?![\\w$])`,
        "g",
    );

    const found: Mention[] = [];

    for (const match of text.matchAll(pattern)) {
        const [whole, , name] = match;
        const nameEnd = match.index + whole.length;

        if (!namesType(name, text.slice(0, match.index), text.slice(nameEnd))) {
            continue;
        }

        const end = afterArguments(text, nameEnd);
        const declaration = typeNamed(text.slice(match.index, end), declarations);

        if (declaration && !seen.has(declaration)) {
            seen.add(declaration);
            found.push({ start: match.index, end, declaration });
        }
    }

    return found;
}
