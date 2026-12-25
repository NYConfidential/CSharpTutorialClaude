/**
 * Finds where a subsection's prose first names each of the topic's types, so the page can link that mention to the
 * type's definition. A generic type is found in all its forms: IEnumerable, IEnumerable<T>, IEnumerable<string>.
 */

import type { TypeDeclaration } from "../../types/lesson";
import { findMember } from "./memberTargets";
import { type Context, methodMentions, type Unresolved } from "./methodMentions";
import { typeNamed } from "./topicTypes";

export interface Mention {
    start: number;
    end: number;
    declaration: TypeDeclaration;
    /** The member named after the type, as in "Enumerable.Repeat"; absent for a type's name alone. */
    member?: string;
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

/**
 * Whether a bold run is nothing but this type's name, as in "**Math** covers the rest". A single capitalised word that
 * labels a paragraph or list item, such as "**Environment**:", is only English.
 */
function isBoldName(name: string, before: string, rest: string, block: string): boolean {
    if (before !== "" || !/^(<.*>)?$/.test(rest) || /^(JSON|URL|Error)$/.test(name)) {
        return false;
    }

    return !/^[A-Z][a-z]+$/.test(name) || !block.startsWith(`**${name}**:`);
}

/** A generic type's arguments, to three levels deep. */
const ARGUMENTS = "<(?:[^<>()]|<(?:[^<>()]|<[^<>]*>)*>)*>";

/**
 * The first mention in this text of each member named with its type, such as "Enumerable.Repeat<T>" or "string.Join",
 * that isn't in seen yet. A member is linked only when a definition of that type on the page declares it.
 */
function memberMentions(text: string, names: string, declarations: TypeDeclaration[], seen: Set<string>): Mention[] {
    const pattern = new RegExp(
        `(?<![\\w$.])(?:(?:System|Microsoft)(?:\\.[A-Z]\\w*)*\\.)?(${names})((?:${ARGUMENTS})?)\\??` +
            `\\.([A-Za-z_]\\w*)(?:${ARGUMENTS})?`,
        "g",
    );

    const found: Mention[] = [];

    for (const match of text.matchAll(pattern)) {
        const [whole, name, typeArguments, member] = match;

        const declaring = declarations.filter((d) => d.type.replace(/<.*>$/, "") === name && findMember(d.code, member));

        // "Task<int>.Result" is the generic type's member, "Task.Result" the plain one's when both have it.
        const declaration = declaring.find((d) => d.type.includes("<") === (typeArguments !== "")) ?? declaring.at(0);

        const key = `${name}.${member}`;

        if (declaration && !seen.has(key)) {
            seen.add(key);
            found.push({ start: match.index, end: match.index + whole.length, declaration, member });
        }
    }

    return found;
}

/** The first mention in this text of each type that isn't in seen yet, in the order written; adds them to seen. */
export function typeMentions(
    text: string,
    declarations: TypeDeclaration[],
    seen: Set<TypeDeclaration>,
    seenMembers: Set<string>,
    context: Context,
    unresolved?: Unresolved[],
): Mention[] {
    const names = [...new Set(declarations.map((d) => d.type.replace(/<.*>$/, "")))];

    if (names.length === 0) {
        return [];
    }

    // Longest first, so "Intl.NumberFormat" isn't read as a shorter name.
    const either = names
        .sort((a, b) => b.length - a.length)
        .map(escape)
        .join("|");

    const pattern = new RegExp(`(?<![\\w$.])((?:(?:System|Microsoft)(?:\\.[A-Z]\\w*)*\\.)?)(${either})(?![\\w$])`, "g");

    const members = memberMentions(text, either, declarations, seenMembers);
    const found: Mention[] = [...members];

    for (const match of text.matchAll(pattern)) {
        const [whole, namespace, name] = match;
        const nameEnd = match.index + whole.length;

        const before = text.slice(0, match.index);
        const rest = text.slice(nameEnd);

        // A name written with its namespace, such as System.Math, can only be the type.
        const named =
            namespace !== "" ||
            (context.bold && isBoldName(name, before, rest, context.block ?? text)) ||
            namesType(name, before, rest);

        if (!named || members.some((m) => match.index < m.end && nameEnd > m.start)) {
            continue;
        }

        const end = afterArguments(text, nameEnd);
        const declaration = typeNamed(text.slice(match.index, end), declarations);

        if (declaration && !seen.has(declaration)) {
            seen.add(declaration);
            found.push({ start: match.index, end, declaration });
        }
    }

    found.push(...methodMentions(text, declarations, seenMembers, context, found, unresolved));
    return found.sort((a, b) => a.start - b.start);
}
