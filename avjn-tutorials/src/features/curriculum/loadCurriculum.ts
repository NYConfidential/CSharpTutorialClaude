/** Picks where the open tutorial's modules come from. */
import { loadCurriculumFromApi } from "../../app/data/api";
import { loadCurriculumFromJson } from "../../app/data/json";
import { apiChosen } from "../../app/data/source";
import type { Curriculum } from "../../types/curriculum";

export type CurriculumSource = "files" | "api" | "api-failed";

interface LoadedCurriculum {
    curriculum: Curriculum;
    source: CurriculumSource;
}

/** From the API when the reader chose it, and from the files otherwise, or if the API doesn't answer. */
export async function loadCurriculum(): Promise<LoadedCurriculum> {
    if (!apiChosen()) {
        return { curriculum: await loadCurriculumFromJson(), source: "files" };
    }

    try {
        return { curriculum: await loadCurriculumFromApi(), source: "api" };
    } catch (error) {
        console.warn("Could not load the modules from the API", error);
        return { curriculum: await loadCurriculumFromJson(), source: "api-failed" };
    }
}
