/**
 * Finds where a subsection's prose names a method without its type, such as "TryPop" in the Stack<T> subsection, and
 * works out which of the topic's types it belongs to. A name that could be two types' is left alone.
 */

import type { TypeDeclaration } from "../../types/lesson";
import type { Mention } from "./typeMentions";

/** What a subsection says about its types, besides the run of prose being read. */
export interface Context {
    /** The section's and the subsection's titles. */
    titles: string;
    /** Every example and exercise in the subsection. */
    code: string;
    /** All of its prose. */
    prose: string;
    /** The types the subsection itself declares. */
    declared: string[];
    /** Whether the run being read is bold, and the paragraph or list item it is part of. */
    bold?: boolean;
    block?: string;
}

const BARE = /<.*>$/;

/** A method's type parameters, to three levels deep, so that a generic return type isn't read as the name. */
const GENERIC = "<(?:[^<>()\\n]|<(?:[^<>()\\n]|<[^<>()\\n]*>)*>)*>";

const KEYWORDS = /^(bool|byte|char|decimal|double|float|int|long|object|short|string|where|new)$/;

/** Names nearly every type has: only the receiver, a title or the paragraph says which is meant. */
const UNIVERSAL =
    /^(ToString|Equals|GetHashCode|GetType|CompareTo|Dispose|DisposeAsync|Parse|TryParse|get|set|clear|removeItem)$/;

/** Names that are also a type's, such as Range, are methods only when written as a call. */
const TYPE_NAMES = /^(Array|Dictionary|HashSet|List|Index|Range|Lookup|Memory|Span|Task|Lock|Timer)$/;

function escape(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The names of the methods a definition declares: on its least indented lines, so parameters aren't taken. */
const declared = new Map<string, string[]>();

function methodNames(code: string): string[] {
    let names = declared.get(code);

    if (!names) {
        const body = code.slice(code.indexOf("{") + 1);
        const indent = Math.min(...Array.from(body.matchAll(/^([ \t]+)[^ \t\n}/:]/gm), (match) => match[1].length));
        // Conversion operators are named for a type, not a method.
        const members = body.replace(/^.*\boperator\b.*$/gm, "");

        const lines = new RegExp(
            `^[ \\t]{${indent}}(?![ \\t]|//|:)[^(\\n]*?(?<![\\w.$])([A-Za-z_]\\w*)\\??(?:${GENERIC})?\\(`,
            "gm",
        );

        names = indent === Infinity ? [] : [...new Set(Array.from(members.matchAll(lines), (match) => match[1]))];
        declared.set(code, names);
    }

    return names;
}

/** Each method the definitions declare, with the definitions that do. */
function methodsOf(declarations: TypeDeclaration[]): Map<string, TypeDeclaration[]> {
    const methods = new Map<string, TypeDeclaration[]>();

    for (const declaration of declarations) {
        const own = declaration.type.replace(BARE, "");

        for (const name of methodNames(declaration.code)) {
            // A constructor is the type's own name, which is linked as a type.
            // One letter is a type parameter, and a keyword is never a method.
            if (name !== own && name.length > 1 && !KEYWORDS.test(name)) {
                methods.set(name, [...(methods.get(name) ?? []), declaration]);
            }
        }
    }

    return methods;
}

/** Whether one of the types has a property of this name, which a bare word could just as well mean. */
function isProperty(name: string, declarations: TypeDeclaration[]): boolean {
    const property = new RegExp(`(?<![\\w.$])${name}\\s*(\\{|=>)`);
    return declarations.some((declaration) => property.test(declaration.code));
}

/** Whether a TypeScript example writes its own function of this name, which the prose then means. */
function isOwn(name: string, code: string, language: string): boolean {
    const own = new RegExp(
        `\\bfunction ${name}\\b|\\bconst ${name} =|(^|[{,;]\\s*)(async )?${name}(<[^>()]*>)?(: *(async )?[(<]|\\([^()]*\\)(: [^{;]+)? \\{)`,
        "m",
    );

    return language !== "csharp" && own.test(code);
}

/** Words that, after a single word opening a sentence, show it is a name: "Peek looks", "Dequeue and Peek". */
const SPOKEN_OF =
    /^(\*\*)?(\([^)]*\))?(,| (and|or|is|does|returns|throws|takes|looks|removes|adds|blocks|starts|waits|creates|gives|reads|writes|copies|checks|runs|puts|moves|keeps|only|never|also|with|on)\b)/;

/** Whether these letters name the method here, or are only an English word. */
function namesMethod(name: string, before: string, rest: string, others: string, bold: boolean): boolean {
    // Bold on its own, or written as a call.
    const marked = bold ? before === "" : before.endsWith("**");

    if (
        (marked && (bold ? /^(<[^*]*>)?(\([^*]*\))?$/ : /^(<[^*]*>)?(\([^*]*\))?\*\*/).test(rest)) ||
        /^(<[\w, ?]*>)?\(/.test(rest)
    ) {
        return !/\bnew $/.test(before);
    }

    // Part of a hyphenated name or a path.
    if (/[\w/]-$|[/#@]$/.test(before) || /^(-\w|\/|\.\w)/.test(rest)) {
        return false;
    }

    // Two words run together, such as TryPop or toSorted, are never English.
    if (/[a-z][A-Z]/.test(name)) {
        return true;
    }

    // Listed next to another method: "Push, Pop, Peek", "map and filter".
    const beside =
        new RegExp(`(?<![\\w$.])(${others})(\\(\\))?(, | and | or |/)$`).test(before) ||
        new RegExp(`^(\\(\\))?(, | and | or )(${others})(?![\\w$])`).test(rest);

    if (/^[a-z]/.test(name)) {
        return beside && /[A-Z_]|\b(map|filter|reduce|forEach|flatMap|findIndex)\b/.test(`${before.slice(-30)}${name}`);
    }

    const opens = /(^|[.!?:]\s+|\n\s*(- |\d+\. )?|\*\*)$/.test(before);
    return !opens || beside || SPOKEN_OF.test(rest);
}

/** The type of the variables the code calls this method on: "Stack" for stack.Push when stack is a new Stack<int>. */
function receivers(name: string, code: string): Set<string> {
    const types = new Set<string>();

    for (const [, receiver] of code.matchAll(new RegExp(`(?<![\\w$.])([A-Za-z_]\\w*)\\??\\.${escape(name)}\\b`, "g"))) {
        if (/^[A-Z]/.test(receiver)) {
            types.add(receiver);
            continue;
        }

        const made =
            new RegExp(`\\b${receiver}\\b\\s*=\\s*new\\s+([A-Z]\\w*)`).exec(code) ??
            new RegExp(`\\b([A-Z]\\w*)(?:<[^;=()]*>)?\\??\\s+${receiver}\\b\\s*[=;,)]`).exec(code);

        if (made) {
            types.add(made[1]);
        }
    }

    return types;
}

function namedIn(text: string, type: string): boolean {
    return new RegExp(`(?<![\\w$])${escape(type)}(?![\\w$])`).test(text);
}

/** The one type this method belongs to here; undefined when nothing says which, or when it is another type's. */
function resolve(name: string, declaring: TypeDeclaration[], text: string, context: Context): TypeDeclaration | undefined {
    const types = [...new Set(declaring.map((d) => d.type.replace(BARE, "")))];
    const called = receivers(name, context.code);
    const everywhere = [context.titles, context.prose, context.code, ...context.declared].join("\n");

    const clues: ((type: string) => boolean)[] = [
        (type) => called.has(type),
        (type) => namedIn(context.titles, type),
        (type) => namedIn(text, type),
        (type) => context.declared.some((d) => d.replace(BARE, "") === type),
        (type) => namedIn(everywhere, type),
    ];

    const universal = UNIVERSAL.test(name);

    for (const clue of universal ? clues.slice(0, 2) : clues) {
        const found = types.filter(clue);

        if (found.length === 1) {
            return declaring.find((d) => d.type.replace(BARE, "") === found[0]);
        }

        if (found.length > 1) {
            return undefined;
        }
    }

    // The code calls it on some other type, so the topic's one isn't meant.
    return types.length === 1 && called.size === 0 && !universal ? declaring[0] : undefined;
}

export interface Unresolved {
    name: string;
    types: string[];
}

/**
 * The first mention in this text of each method named without its type that isn't in seen yet. taken are the
 * stretches already linked. unresolved, when given, collects the names left alone.
 */
export function methodMentions(
    text: string,
    declarations: TypeDeclaration[],
    seen: Set<string>,
    context: Context,
    taken: Mention[],
    unresolved?: Unresolved[],
): Mention[] {
    const methods = methodsOf(declarations);

    if (methods.size === 0) {
        return [];
    }

    const either = [...methods.keys()].sort((a, b) => b.length - a.length).join("|");

    // "Console.WriteLine" is left to the links for Type.Member; after any other receiver the type isn't known.
    const pattern = new RegExp(`(?<![\\w$.])(${either})(?![\\w$])`, "g");
    const found: Mention[] = [];

    for (const match of text.matchAll(pattern)) {
        const [, name] = match;
        const end = match.index + name.length;
        const declaring = methods.get(name) ?? [];
        const already = declaring.some((d) => seen.has(`${d.type.replace(BARE, "")}.${name}`));

        if (
            already ||
            // Part of a generic argument or of a statement; or the reader's own method, to be written.
            /(<|= |\w\(|\bmethod )$/.test(text.slice(0, match.index)) ||
            /^ override\b/.test(text.slice(end)) ||
            (name === "catch" && text.slice(0, match.index).endsWith("try and ")) ||
            isOwn(name, context.code, declaring[0].language) ||
            (!/^(<[\w, ?]*>)?\(/.test(text.slice(end)) &&
                (TYPE_NAMES.test(name) || /^(try|isError)$/.test(name) || isProperty(name, declarations))) ||
            taken.some((m) => match.index < m.end && end > m.start) ||
            !namesMethod(name, text.slice(0, match.index), text.slice(end), either, context.bold ?? false)
        ) {
            continue;
        }

        const declaration = resolve(name, declaring, context.block ?? text, context);

        // "such as Add or CompareTo" is not HashCode's Add.
        const meant = declaration?.type !== "HashCode" || namedIn(context.block ?? text, "HashCode");

        if (declaration && meant) {
            seen.add(`${declaration.type.replace(BARE, "")}.${name}`);
            found.push({ start: match.index, end, declaration, member: name });
        } else {
            unresolved?.push({ name, types: declaring.map((d) => d.type) });
        }
    }

    return found;
}
