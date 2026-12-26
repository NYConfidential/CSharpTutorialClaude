/**
 * The browser history the app writes its places to. In a browser tab this is window.history itself.
 *
 * The installed app keeps the list of places here instead, because adding a history step on every pick stopped the
 * screen from redrawing for seconds on Android. The browser then holds only two steps, "base" and "top", added once:
 * picks rewrite the current one, as scrolling does. A Back press drops to "base"; the app takes the place before from
 * its own list and goes forward to "top" again, ready for the next press. At the first place it stays on "base", so one
 * more Back leaves the app.
 */

/** Marks the two browser steps of the installed app, saying which of them this is. */
export const STEP_MARK = "tutorial:step";
const KEPT = 100;

interface Place {
    state: unknown;
    url: string;
}

export interface Steps {
    readonly state: unknown;
    pushState(state: unknown, unused: string, url: string): void;
    replaceState(state: unknown, unused: string, url?: string): void;
    back(): void;
    /** Calls onPop on Back and Forward, and onHash for an address that changed some other way. */
    listen(onPop: () => void, onHash: () => void): () => void;
}

const browserSteps: Steps = {
    get state(): unknown {
        return window.history.state;
    },
    pushState: (state, unused, url) => window.history.pushState(state, unused, url),
    replaceState: (state, unused, url) => window.history.replaceState(state, unused, url),
    back: () => window.history.back(),
    listen(onPop, onHash) {
        window.addEventListener("popstate", onPop);
        window.addEventListener("hashchange", onHash);
        return () => {
            window.removeEventListener("popstate", onPop);
            window.removeEventListener("hashchange", onHash);
        };
    },
};

const mark = (): unknown => (window.history.state as Record<string, unknown> | null)?.[STEP_MARK];
const absolute = (url: string) => new URL(url, window.location.href).href;

function ownSteps(): Steps {
    // Kept for a reload, such as the update bar's Refresh, and for coming back from another page.
    const key = `tutorial:places:${window.location.pathname}${window.location.search}`;
    let places: Place[] = [];
    let at = 0;

    try {
        const saved = mark() ? (JSON.parse(sessionStorage.getItem(key)!) as { places: Place[]; at: number }) : null;
        if (saved?.places[saved.at]) {
            ({ places, at } = saved);
        }
    } catch {
        // Without storage the list starts afresh.
    }

    if (!places.length) {
        places = [{ state: mark() ? null : window.history.state, url: window.location.href }];
    }

    function keep() {
        try {
            sessionStorage.setItem(key, JSON.stringify({ places, at }));
        } catch {
            // Storage can be full or disabled; Back still works until a reload.
        }
    }

    /** Writes the current place's address into the browser's current step. */
    function show(which: unknown = mark() ?? "base") {
        window.history.replaceState({ [STEP_MARK]: which }, "", places[at].url);
        keep();
    }

    function add(place: Place) {
        places = [...places.slice(0, at + 1), place].slice(-KEPT);
        at = places.length - 1;
    }

    show();

    return {
        get state(): unknown {
            return places[at].state;
        },
        pushState(state, _unused, url) {
            add({ state, url: absolute(url) });

            // The one browser step is added at the first pick, and again after Back has gone all the way down.
            if (mark() !== "top") {
                show("base");
                window.history.pushState({ [STEP_MARK]: "top" }, "", places[at].url);
                keep();
            } else {
                show("top");
            }
        },
        replaceState(state, _unused, url) {
            places[at] = { state, url: url === undefined ? places[at].url : absolute(url) };
            show();
        },
        back: () => window.history.back(),
        listen(onPop) {
            // True between going down to "base" and coming forward to "top" again.
            let returning = false;

            function onPopState() {
                const which = mark();

                if (which === "base" && at > 0) {
                    // The list moves only once the app can be told, so that a save still pending in between
                    // goes to the place being left, not the one before it.
                    if (at > 1) {
                        returning = true;
                        window.history.forward();
                        return;
                    }

                    at = 0;
                } else if (which === "top" && returning) {
                    returning = false;
                    at -= 1;
                } else if (which) {
                    return;
                } else {
                    // An address the browser added by itself, such as a typed hash.
                    add({ state: null, url: window.location.href });
                    show("top");
                    onPop();
                    return;
                }

                show(which);
                onPop();
            }

            window.addEventListener("popstate", onPopState);
            return () => window.removeEventListener("popstate", onPopState);
        },
    };
}

let chosen: Steps | null = null;

/** Picked when first used: the installed app's own list, or the browser's history. */
export function steps(): Steps {
    chosen ??= window.matchMedia("(display-mode: standalone)").matches ? ownSteps() : browserSteps;
    return chosen;
}
