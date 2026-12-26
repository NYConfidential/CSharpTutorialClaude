/**
 * A topic's types: each one its subsections declare, listed once at the top of the topic's page. Subsections link to
 * them by name, and a link remembers where it was, so the reader can come straight back.
 */

import type { ContentNode, TypeDeclaration } from "../../types/lesson";
import { openOverlay } from "../navigation/history";
import { uiZoom } from "../settings/uiZoom";
import { clearMember, showMember } from "./memberTargets";

const OTHER_MEMBERS = "// … other members";
const MORE_OVERLOADS = "// … more overloads";

function typeKey({ namespace, type }: TypeDeclaration): string {
    return namespace ? `${namespace}.${type}` : type;
}

export function topicIdOf(subsectionId: string): string {
    return subsectionId.split(".").slice(0, 3).join(".");
}

export function typeAnchorId(topicId: string, declaration: TypeDeclaration): string {
    return `${topicId}-type-${typeKey(declaration).replace(/[^A-Za-z0-9]+/g, "-")}`;
}

/**
 * A type's header: "System: int". One the compiler generates has no namespace, and says what it was generated from
 * when its code does: "Compiler-generated: record Person".
 */
export function typeLabel({ namespace, type, language, code }: TypeDeclaration): string {
    if (namespace) {
        return `${namespace}: ${type}`;
    }

    if (language !== "csharp") {
        return type;
    }

    const source = /Generated from: (record struct|record|class|struct|enum|delegate|interface) (\w+)/.exec(code);
    return `Compiler-generated: ${source && source[2] === type ? `${source[1]} ` : ""}${type}`;
}

interface Member {
    text: string;
    more: boolean;
}

/** The members between a declaration's braces; one may run over several lines. */
function membersOf(body: string[]): { members: Member[]; partial: boolean } {
    const members: Member[] = [];
    let lines: string[] = [];
    let depth = 0;
    let partial = false;

    for (const line of body) {
        const text = line.trim();

        if (text === OTHER_MEMBERS) {
            partial = true;
        } else if (text === MORE_OVERLOADS && members.length > 0) {
            members[members.length - 1].more = true;
        } else if (text) {
            lines.push(line);
            depth += (text.match(/[([{]/g)?.length ?? 0) - (text.match(/[)\]}]/g)?.length ?? 0);

            if (depth <= 0 && /[;}]$/.test(text)) {
                members.push({ text: lines.join("\n"), more: false });
                lines = [];
                depth = 0;
            }
        }
    }

    // An enum's values end with commas, not semicolons.
    if (lines.length > 0) {
        members.push({ text: lines.join("\n"), more: false });
    }

    return { members, partial };
}

function memberName(text: string): string {
    return /(\w+)\s*(?:<[^()]*>)?\s*[({;=]/.exec(text)?.[1] ?? text;
}

function isData(group: string): boolean {
    return !group.includes("(") && !group.includes("//");
}

/**
 * One declaration for a type that subsections show different members of: every member any of them has, overloads kept
 * together. They share the lines up to the opening brace.
 */
function mergeCode(codes: string[]): string {
    if (codes.length === 1) {
        return codes[0];
    }

    const groups = new Map<string, Map<string, Member>>();
    let partial = true;

    for (const code of codes) {
        const lines = code.split("\n");
        const parsed = membersOf(lines.slice(lines.indexOf("{") + 1, -1));
        partial &&= parsed.partial;

        for (const member of parsed.members) {
            const name = memberName(member.text);
            const group = groups.get(name) ?? new Map<string, Member>();
            const signature = member.text.replace(/\s+/g, " ");
            const seen = group.get(signature);
            group.set(signature, { text: member.text, more: member.more || (seen?.more ?? false) });
            groups.set(name, group);
        }
    }

    const body = [...groups.values()].map((group) => {
        const members = [...group.values()];
        const more = members.some((member) => member.more) ? [`    ${MORE_OVERLOADS}`] : [];
        return [...members.map((member) => member.text), ...more].join("\n");
    });

    if (partial) {
        body.push(`    ${OTHER_MEMBERS}`);
    }

    // Fields and properties sit on neighbouring lines, as each declaration has them; anything else gets a blank line.
    const text = body.reduce(
        (all, group, i) => `${all}${i === 0 ? "" : isData(body[i - 1]) && isData(group) ? "\n" : "\n\n"}${group}`,
        "",
    );

    const lines = codes[0].split("\n");
    return [...lines.slice(0, lines.indexOf("{") + 1), text, "}"].join("\n");
}

function declarationsIn(node: ContentNode): TypeDeclaration[] {
    return node.level === "subsection" ? (node.declarations ?? []) : node.children.flatMap(declarationsIn);
}

/** Each type the topic's subsections declare, once, in the order the page first uses them. */
export function topicTypes(topic: ContentNode): TypeDeclaration[] {
    const byKey = new Map<string, TypeDeclaration[]>();

    for (const declaration of declarationsIn(topic)) {
        const key = typeKey(declaration);
        byKey.set(key, [...(byKey.get(key) ?? []), declaration]);
    }

    return [...byKey.values()].map((found) => ({
        ...found[0],
        code: mergeCode([...new Set(found.map((declaration) => declaration.code))]),
    }));
}

/** A name without its type parameters and, for a library type, its namespace. */
function bareName(name: string, namespace?: string): string {
    const short = namespace && name.startsWith(`${namespace}.`) ? name.slice(namespace.length + 1) : name;
    return short.replace(/<.*>$/, "");
}

/** The declared type a name in prose stands for, if any; a generic type before a plain one of the same name. */
export function typeNamed(text: string, declarations: TypeDeclaration[]): TypeDeclaration | undefined {
    const named = declarations.filter((d) => bareName(text, d.namespace) === bareName(d.type));
    return named.find((d) => d.type === text) ?? named.find((d) => d.type.includes("<")) ?? named[0];
}

export interface TypeVisit {
    anchorId: string;
    /** The subsection the reader came from. */
    from: string;
    link: HTMLElement;
    /** Where the link was on the screen. */
    offset: number;
}

let visit: TypeVisit | null = null;
let step: ReturnType<typeof openOverlay> | null = null;
let listener: (visit: TypeVisit | null) => void = () => {};

export function onTypeVisit(next: (visit: TypeVisit | null) => void) {
    listener = next;
}

function returnToLink({ link, offset }: TypeVisit) {
    window.requestAnimationFrame(() => {
        link.scrollIntoView({ block: "start" });
        const moved = link.getBoundingClientRect().top - offset;
        const main = link.closest("main");

        if (main && getComputedStyle(main).overflowY !== "visible") {
            main.scrollBy({ top: moved / uiZoom() });
        } else {
            window.scrollBy({ top: moved });
        }

        link.focus({ preventScroll: true });
    });
}

/**
 * Jumps to a type at the top of the page, or to one of its members there. The browser's Back returns to the link, as
 * comeBack does.
 */
export function visitType(declaration: TypeDeclaration, from: string, link: HTMLElement, member?: string) {
    const anchorId = typeAnchorId(topicIdOf(from), declaration);
    const target = document.getElementById(anchorId);

    if (!target) {
        return;
    }

    // Another link takes over from the line highlighted before, whether or not it names a member.
    clearMember();
    visit = { anchorId, from, link, offset: link.getBoundingClientRect().top };
    // A second link tapped before going back replaces the place to return to, not adds a step.
    step ??= openOverlay(() => {
        const left = visit;
        visit = null;
        step = null;
        listener(null);
        clearMember();

        if (left) {
            returnToLink(left);
        }
    });

    listener(visit);
    window.requestAnimationFrame(() => {
        if (member) {
            showMember(target, member);
        } else {
            target.scrollIntoView({ block: "start" });
        }
    });
}

export function comeBack() {
    step?.dismiss();
}

/** For when the reader goes elsewhere instead of back. */
export function forgetVisit() {
    step?.release();
    step = null;
    visit = null;
    clearMember();
    listener(null);
}
