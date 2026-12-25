/** Loading from the site's JSON files. api.ts loads the same things from the API. */
import type { Curriculum } from "../../types/curriculum";
import { fetchJson } from "../content";
import { TUTORIALS } from "../tutorials";
import type { ListedTutorial } from "./types";

/** Built into the app from tutorials.json, so it needs no request. */
export const tutorialListFromJson: ListedTutorial[] = TUTORIALS;

export function loadCurriculumFromJson(): Promise<Curriculum> {
    return fetchJson<Curriculum>("curriculum.json");
}
