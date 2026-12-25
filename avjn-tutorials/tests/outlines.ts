/** Reads the tutorials' outlines and content from public/content/, for the unit and end-to-end tests. */
import TUTORIALS from "../src/app/tutorials.json" with { type: "json" };
import type { Curriculum } from "../src/types/curriculum.ts";
import type { ModuleContent } from "../src/types/lesson.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const CONTENT = join(import.meta.dirname, "..", "public", "content");

export const TUTORIAL_IDS = TUTORIALS.map((tutorial) => tutorial.id);

export function readContent<T>(tutorialId: string, path: string): T {
    return JSON.parse(readFileSync(join(CONTENT, tutorialId, path), "utf8")) as T;
}

export function readCurriculum(tutorialId: string): Curriculum {
    return readContent<Curriculum>(tutorialId, "curriculum.json");
}

export function readModule(tutorialId: string, contentFile: string): ModuleContent {
    return readContent<ModuleContent>(tutorialId, contentFile);
}
