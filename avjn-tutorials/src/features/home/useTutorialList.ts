import { TUTORIALS } from "../../app/tutorials";
import { useEffect, useState } from "react";

/** What the front page shows of a tutorial. */
export type ListedTutorial = Pick<(typeof TUTORIALS)[number], "id" | "title" | "description">;

/** Where the list on screen came from: the files, or the API when the reader chose it. */
export type ListSource = "files" | "asking-api" | "api" | "api-failed";

interface TutorialList {
    tutorials: ListedTutorial[];
    source: ListSource;
    useApi: boolean;
    setUseApi: (useApi: boolean) => void;
}

const API_URL = "https://avjn-tutorials-api-fsa9c5ckbdgmeeez.centralus-01.azurewebsites.net/api/tutorials";
/** The free web app and database both sleep when unused, and waking them can take over a minute. */
const API_TIMEOUT_MS = 120_000;
/** The reader's choice, "api" or "static", kept in this browser. */
const STORAGE_KEY = "tutorial:source";
/** The same choice in the address, "?source=api" or "?source=static", which wins over the kept one. */
const PARAM = "source";

function chosenApi(): boolean {
    const asked = new URLSearchParams(window.location.search).get(PARAM);

    if (asked === "api" || asked === "static") {
        return asked === "api";
    }

    try {
        return localStorage.getItem(STORAGE_KEY) === "api";
    } catch {
        return false;
    }
}

/** Keeps the choice and makes the address say the same, without loading the page again. */
function remember(useApi: boolean) {
    const address = new URL(window.location.href);

    if (useApi) {
        address.searchParams.set(PARAM, "api");
    } else {
        address.searchParams.delete(PARAM);
    }

    window.history.replaceState(window.history.state, "", address);

    try {
        localStorage.setItem(STORAGE_KEY, useApi ? "api" : "static");
    } catch {
        // Storage may be full or turned off; the choice then lasts until the page is closed.
    }
}

/**
 * The front page's tutorials, from the files or from the API. With the API, the list from the files shows at once,
 * the API's list replaces it when it arrives, and the files' list stays if it doesn't.
 */
export function useTutorialList(): TutorialList {
    const [useApi, setUseApi] = useState(chosenApi);
    /** What the API said; null while it hasn't answered. */
    const [answer, setAnswer] = useState<ListedTutorial[] | "failed" | null>(null);

    useEffect(() => {
        remember(useApi);

        if (!useApi) {
            return;
        }

        const left = new AbortController();

        async function ask() {
            try {
                const signal = AbortSignal.any([left.signal, AbortSignal.timeout(API_TIMEOUT_MS)]);
                const response = await fetch(API_URL, { signal });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                setAnswer((await response.json()) as ListedTutorial[]);
            } catch (error) {
                if (!left.signal.aborted) {
                    console.warn("Could not load the tutorial list from the API", error);
                    setAnswer("failed");
                }
            }
        }

        void ask();
        return () => left.abort();
    }, [useApi]);

    function choose(next: boolean) {
        if (next !== useApi) {
            setAnswer(null);
            setUseApi(next);
        }
    }

    const fromApi = useApi && Array.isArray(answer);
    const waiting = answer === "failed" ? "api-failed" : "asking-api";

    return {
        tutorials: fromApi ? answer : TUTORIALS,
        source: !useApi ? "files" : fromApi ? "api" : waiting,
        useApi,
        setUseApi: choose,
    };
}
