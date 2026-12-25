/**
 * Turns a dotted content ID such as "13.5.2.1.1" into level labels.
 * Each part of the ID gets the prefix of its level:
 * M = Module, L = Lesson, T = Topic, S = Section, Ss = Subsection. A subsection's own badge carries its section's
 * number as well as its own, as in "Ss3.1".
 * A module's interview-preparation pages, "13.quizzes" and "13.interview", get Q and IQ.
 */

import { type AssessmentKind, assessmentKindOf } from "../../types/assessment";
import type { ContentLevel } from "../../types/lesson";

export const LEVEL_PREFIXES = ["M", "L", "T", "S", "Ss"] as const;

export const LEVEL_NAMES: Record<ContentLevel, string> = {
    module: "Module",
    lesson: "Lesson",
    topic: "Topic",
    section: "Section",
    subsection: "Subsection",
};

export const ASSESSMENT_PREFIXES: Record<AssessmentKind, string> = {
    quizzes: "Q",
    interview: "IQ",
};

export const ASSESSMENT_NAMES: Record<AssessmentKind, string> = {
    quizzes: "Quizzes",
    interview: "Interview Questions",
};

function parts(id: string): string[] {
    return id.split(".").slice(0, LEVEL_PREFIXES.length);
}

/** The node's own label, e.g. "13.5.2.3.1" → "Ss3.1", "13.5" → "L5". */
export function levelLabel(id: string): string {
    const kind = assessmentKindOf(id);

    if (kind) {
        return ASSESSMENT_PREFIXES[kind];
    }

    const all = parts(id);
    const last = all.length - 1;

    if (LEVEL_PREFIXES[last] === "Ss") {
        return `Ss${all[last - 1]}.${all[last]}`;
    }

    return `${LEVEL_PREFIXES[last]}${all[last]}`;
}

/** The full path, e.g. "13.5.2.1.1" → "M13.L5.T2.S1.Ss1". */
export function levelPath(id: string): string {
    const kind = assessmentKindOf(id);

    if (kind) {
        return `${levelPath(id.slice(0, id.lastIndexOf(".")))}.${ASSESSMENT_PREFIXES[kind]}`;
    }

    return parts(id)
        .map((part, i) => `${LEVEL_PREFIXES[i]}${part}`)
        .join(".");
}

/** Hover text that spells the path out, e.g. "Module 13 › Lesson 5 › Topic 2". */
export function levelPathTitle(id: string): string {
    const kind = assessmentKindOf(id);

    if (kind) {
        return `${levelPathTitle(id.slice(0, id.lastIndexOf(".")))} › ${ASSESSMENT_NAMES[kind]}`;
    }

    const names = Object.values(LEVEL_NAMES);
    return parts(id)
        .map((part, i) => `${names[i]} ${part}`)
        .join(" › ");
}
