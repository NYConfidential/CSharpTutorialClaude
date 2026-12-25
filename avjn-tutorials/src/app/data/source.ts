/**
 * Where content comes from: the site's JSON files (static, the default) or the API, which reads the database. The front
 * page's switch sets it, and the browser keeps it for the tutorials' pages. json.ts and api.ts do the loading.
 */

/** The reader's choice, "api" or "static", kept in this browser. */
const STORAGE_KEY = "tutorial:source";
/** The same choice in the address, "?source=api" or "?source=static", which wins over the kept one. */
const PARAM = "source";

function store(useApi: boolean) {
    try {
        localStorage.setItem(STORAGE_KEY, useApi ? "api" : "static");
    } catch {
        // Storage may be full or turned off; the choice then lasts until the page is closed.
    }
}

export function apiChosen(): boolean {
    const asked = new URLSearchParams(window.location.search).get(PARAM);

    if (asked === "api" || asked === "static") {
        store(asked === "api");
        return asked === "api";
    }

    try {
        return localStorage.getItem(STORAGE_KEY) === "api";
    } catch {
        return false;
    }
}

/** Keeps the choice and makes the address say the same, without loading the page again. */
export function chooseSource(useApi: boolean) {
    const address = new URL(window.location.href);

    if (useApi) {
        address.searchParams.set(PARAM, "api");
    } else {
        address.searchParams.delete(PARAM);
    }

    window.history.replaceState(window.history.state, "", address);
    store(useApi);
}
