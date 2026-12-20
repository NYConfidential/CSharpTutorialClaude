import type { AssessmentKind } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import type { ModuleContent } from "../../types/lesson";
import { ASSESSMENT_NAMES, levelPath } from "../curriculum/levelLabels";
import { findNode } from "../lessons/lessonsSlice";

/**
 * The level path and titles for a "Discuss with Claude" prompt about a question on a module's Quizzes or Interview
 * Questions page, e.g. "M13 Q" and ["Module 13: Generics", "Quizzes: Quiz 2: …", "Covers L2: …"].
 */
export function assessmentPromptContext(
    module: CurriculumModule,
    kind: AssessmentKind,
    content: ModuleContent | null,
    page: string,
    relatedIds: string[],
): { path: string; trail: string[] } {
    const covers = relatedIds.map((id) => {
        const title = content ? findNode(content, id)?.title : undefined;
        return title ? `Covers ${levelPath(id)}: ${title}` : `Covers ${levelPath(id)}`;
    });

    return {
        path: levelPath(`${module.id}.${kind}`),
        trail: [`Module ${module.id}: ${module.title}`, `${ASSESSMENT_NAMES[kind]}${page ? `: ${page}` : ""}`, ...covers],
    };
}
