import type { AssessmentKind } from "../../types/assessment";
import type { CurriculumModule } from "../../types/curriculum";
import type { ModuleContent } from "../../types/lesson";
import { ASSESSMENT_NAMES, levelPath } from "../curriculum/levelLabels";
import { findNode } from "../lessons/lessonsSlice";

/**
 * The level path and titles for a "Discuss with Claude" prompt about a question on a module's Quizzes or Interview
 * Questions page, e.g. "M13.Q" and ["M13: Generics", "Quizzes: Quiz 2: …", "Covers M13.L2: …"], or about one of a
 * topic's own questions, whose path and trail name the topic.
 */
export function assessmentPromptContext(
    module: CurriculumModule,
    kind: AssessmentKind,
    content: ModuleContent | null,
    page: string,
    relatedIds: string[],
    topicId?: string,
): { path: string; trail: string[] } {
    const covers = relatedIds.map((id) => {
        const title = content ? findNode(content, id)?.title : undefined;
        return title ? `Covers ${levelPath(id)}: ${title}` : `Covers ${levelPath(id)}`;
    });

    const topicTitle = topicId && content ? findNode(content, topicId)?.title : undefined;

    return {
        path: levelPath(`${topicId ?? module.id}.${kind}`),
        trail: [
            `${levelPath(module.id)}: ${module.title}`,
            ...(topicId ? [`${levelPath(topicId)}: ${topicTitle ?? ""}`] : []),
            `${ASSESSMENT_NAMES[kind]}${page ? `: ${page}` : ""}`,
            ...covers,
        ],
    };
}
