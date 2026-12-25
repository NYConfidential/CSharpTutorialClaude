import type { CurriculumLesson, CurriculumModule, CurriculumTopic } from "../../types/curriculum";

/** A page of the tutorial: a lesson's overview, or one of its topics. */
export interface Page {
    /** The lesson's ID for its overview, else the topic's. */
    id: string;
    title: string;
    module: CurriculumModule;
    lesson: CurriculumLesson;
    /** Null on a lesson's overview page. */
    topic: CurriculumTopic | null;
}

/** Every page in reading order: each lesson's overview, then its topics. */
export function listPages(modules: CurriculumModule[]): Page[] {
    return modules.flatMap((module) =>
        module.lessons.flatMap((lesson): Page[] => [
            { id: lesson.id, title: lesson.title, module, lesson, topic: null },
            ...lesson.topics.map((topic) => ({ id: topic.id, title: topic.title, module, lesson, topic })),
        ]),
    );
}

/** The page that shows a lesson, topic, section or subsection, e.g. "2.1.3.1" is on the page of topic "2.1.3". */
export function pageIdOf(nodeId: string): string {
    return nodeId.split(".").slice(0, 3).join(".");
}
