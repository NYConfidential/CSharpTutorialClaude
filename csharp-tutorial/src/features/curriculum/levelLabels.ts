/**
 * Turns a dotted content ID such as "13.5.2.1.1" into level labels.
 * Each part of the ID gets the prefix of its level:
 * M = Module, L = Lesson, T = Topic, S = Section, Ss = Subsection.
 */

import type { ContentLevel } from "../../types/lesson";

export const LEVEL_PREFIXES = ["M", "L", "T", "S", "Ss"] as const;

export const LEVEL_NAMES: Record<ContentLevel, string> = {
    module: "Module",
    lesson: "Lesson",
    topic: "Topic",
    section: "Section",
    subsection: "Subsection",
};

function parts(id: string): string[] {
    return id.split(".").slice(0, LEVEL_PREFIXES.length);
}

/** The node's own label, e.g. "13.5.2.1.1" → "Ss1", "13.5" → "L5". */
export function levelLabel(id: string): string {
    const all = parts(id);
    const last = all.length - 1;
    return `${LEVEL_PREFIXES[last]}${all[last]}`;
}

/** The full path, e.g. "13.5.2.1.1" → "M13 L5 T2 S1 Ss1". */
export function levelPath(id: string): string {
    return parts(id)
        .map((part, i) => `${LEVEL_PREFIXES[i]}${part}`)
        .join(" ");
}

/** Hover text that spells the path out, e.g. "Module 13 › Lesson 5 › Topic 2". */
export function levelPathTitle(id: string): string {
    const names = Object.values(LEVEL_NAMES);
    return parts(id)
        .map((part, i) => `${names[i]} ${part}`)
        .join(" › ");
}
