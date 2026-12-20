/**
 * Shape of public/content/curriculum.json: the outline the app loads at startup.
 * It holds IDs, titles and order only. Lesson content lives in the per-module files
 * under public/content/lessons/ (see ./lesson.ts).
 */

export interface CurriculumTopic {
    /** Stable ID, e.g. "13.1.1". Must match a topic node in the module's content file. */
    id: string;
    order: number;
    title: string;
}

export interface CurriculumLesson {
    /** Stable ID, e.g. "13.1". Must match a lesson node in the module's content file. */
    id: string;
    order: number;
    title: string;
    /** Empty until the module's content file has been written. */
    topics: CurriculumTopic[];
}

export interface CurriculumModule {
    /** Stable ID, e.g. "13". */
    id: string;
    order: number;
    title: string;
    /** Path relative to /content/, e.g. "lessons/module-13.json"; null while the module has no content yet. */
    contentFile: string | null;
    /** Path relative to /content/ of the module's quizzes, e.g. "quizzes/module-13.json"; null or absent until written. */
    quizFile?: string | null;
    /** Path relative to /content/ of the module's interview questions, e.g. "interview/module-13.json"; null or absent until written. */
    interviewFile?: string | null;
    lessons: CurriculumLesson[];
}

export interface Curriculum {
    version: number;
    title: string;
    modules: CurriculumModule[];
}
