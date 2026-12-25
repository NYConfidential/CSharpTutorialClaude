/** Loading from the API, which reads the database. json.ts loads the same things from the site's files. */
import type { Curriculum } from "../../types/curriculum";
import { tutorial } from "../tutorials";
import type { ListedTutorial } from "./types";

const API_URL = "https://avjn-tutorials-api-fsa9c5ckbdgmeeez.centralus-01.azurewebsites.net/api";
/** The free web app and database both sleep when unused, and waking them can take over a minute. */
const API_TIMEOUT_MS = 120_000;

async function getFromApi<T>(path: string, cancel?: AbortSignal): Promise<T> {
    const timeout = AbortSignal.timeout(API_TIMEOUT_MS);
    const signal = cancel ? AbortSignal.any([cancel, timeout]) : timeout;
    const response = await fetch(`${API_URL}/${path}`, { signal });

    if (!response.ok) {
        throw new Error(`The API answered HTTP ${response.status} for ${path}`);
    }

    return (await response.json()) as T;
}

export function loadTutorialListFromApi(cancel: AbortSignal): Promise<ListedTutorial[]> {
    return getFromApi<ListedTutorial[]>("tutorials", cancel);
}

/** The open tutorial's modules, with their lessons and topics. */
export function loadCurriculumFromApi(): Promise<Curriculum> {
    return getFromApi<Curriculum>(`tutorials/${tutorial.id}/curriculum`);
}
