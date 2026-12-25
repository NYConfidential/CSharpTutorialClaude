import { loadTutorialListFromApi } from "../../app/data/api";
import { tutorialListFromJson } from "../../app/data/json";
import { apiChosen, chooseSource } from "../../app/data/source";
import type { ListedTutorial } from "../../app/data/types";
import { useEffect, useState } from "react";

/** Where the list on screen came from: the files, or the API when the reader chose it. */
export type ListSource = "files" | "asking-api" | "api" | "api-failed";

interface TutorialList {
    tutorials: ListedTutorial[];
    source: ListSource;
    useApi: boolean;
    setUseApi: (useApi: boolean) => void;
}

/**
 * The front page's tutorials, from the files or from the API. With the API, the list from the files shows at once,
 * the API's list replaces it when it arrives, and the files' list stays if it doesn't.
 */
export function useTutorialList(): TutorialList {
    const [useApi, setUseApi] = useState(apiChosen);
    /** What the API said; null while it hasn't answered. */
    const [answer, setAnswer] = useState<ListedTutorial[] | "failed" | null>(null);

    useEffect(() => {
        chooseSource(useApi);

        if (!useApi) {
            return;
        }

        const left = new AbortController();

        loadTutorialListFromApi(left.signal).then(setAnswer, (error: unknown) => {
            if (!left.signal.aborted) {
                console.warn("Could not load the tutorial list from the API", error);
                setAnswer("failed");
            }
        });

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
        tutorials: fromApi ? answer : tutorialListFromJson,
        source: !useApi ? "files" : fromApi ? "api" : waiting,
        useApi,
        setUseApi: choose,
    };
}
