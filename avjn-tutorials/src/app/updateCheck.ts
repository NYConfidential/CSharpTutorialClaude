import type { ReactNode } from "react";

/** How long a connection must have lasted for a drop to be answered by reconnecting straight away. */
const SETTLED_MS = 60 * 1000;

let pending = false;
const listeners = new Set<() => void>();

/** Set by the update bar's Refresh button for the page that loads next. */
const REFRESHED_KEY = "tutorial:show-history";

/** Loads the new version, and has it open on what changed. */
export function refreshForUpdate(): void {
    try {
        sessionStorage.setItem(REFRESHED_KEY, "1");
    } catch {
        // Storage can be full or disabled; the refresh still happens.
    }
    window.location.reload();
}

/** Reads the mark and clears it, so that only the load right after Refresh sees it. */
function takeRefreshed(): boolean {
    try {
        const marked = sessionStorage.getItem(REFRESHED_KEY) === "1";
        sessionStorage.removeItem(REFRESHED_KEY);
        return marked;
    } catch {
        return false;
    }
}

/** Whether this page was loaded by the update bar's Refresh button. */
export const openedByRefresh = takeRefreshed();

/** A further row for the update bar, such as the failed tests' one. */
let notice: ReactNode = null;

export function showNotice(row: ReactNode): void {
    notice = row;
    listeners.forEach((listener) => listener());
}

export function shownNotice(): ReactNode {
    return notice;
}

/** For useSyncExternalStore: tells the listener when an update starts waiting. */
export function subscribeToUpdate(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function updatePending(): boolean {
    return pending;
}

/** Whether the site has been deployed again since this page loaded. False when that can't be told. */
export async function newerVersionDeployed(): Promise<boolean> {
    try {
        const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: "no-store" });
        if (!response.ok) return false;

        const { build } = (await response.json()) as { build?: string };
        return !!build && build !== `${__APP_VERSION__} ${__BUILD_TIME__}`;
    } catch {
        // Offline, or no version.json (as on the development server).
        return false;
    }
}

function readMessage(data: string): { type?: string; passed?: boolean; run?: number } {
    try {
        return (JSON.parse(data) as object | null) ?? {};
    } catch {
        return {};
    }
}

/**
 * Notes when the site has been deployed again since this page loaded, so that the update bar can offer a refresh. It
 * never reloads the page itself.
 *
 * The deploy workflow sends a message over a WebSocket. Only a visible page holds a connection, since the free service
 * allows 20 at once; a hidden one closes it and looks for a new version when it's shown again. Nothing runs on a timer.
 */
export function watchForUpdate(): void {
    const tests = () => import("../features/testStatus/testStatus");
    let connecting = false;
    let socket: WebSocket | undefined;

    const disconnect = () => {
        const open = socket;
        socket = undefined;
        open?.close();
    };

    const check = async () => {
        if (pending) return;

        const newer = await newerVersionDeployed();
        // Another check may have found the update while this one was waiting.
        if (!pending && newer) {
            pending = true;
            listeners.forEach((listener) => listener());
        }
    };

    const connect = async () => {
        if (connecting || socket || document.hidden) return;
        connecting = true;

        try {
            const response = await fetch("/api/negotiate", { cache: "no-store" });
            if (!response.ok) return;

            const { url } = (await response.json()) as { url: string };
            // The page may have been hidden while the address was on its way.
            if (document.hidden) return;

            const opened = new WebSocket(url);
            let openedAt = 0;

            opened.addEventListener("open", () => {
                openedAt = Date.now();
                // A deploy may have gone out while there was no connection.
                void check();
            });
            opened.addEventListener("message", (event: MessageEvent<string>) => {
                const message = readMessage(event.data);

                if (message.type === "tests" && message.run) {
                    const { run, passed } = message;
                    void tests().then((status) => status.noteTestRun(run, !passed));
                } else {
                    // A deploy's message only says to look: version.json decides.
                    void check();
                }
            });
            opened.addEventListener("close", () => {
                // Not for a connection this page closed itself.
                if (socket !== opened) return;

                socket = undefined;
                if (openedAt && Date.now() - openedAt > SETTLED_MS) void connect();
            });
            socket = opened;
        } catch {
            // Offline, or no API (as on the development server).
        } finally {
            connecting = false;
        }
    };

    const look = () => {
        if (document.hidden) {
            disconnect();
            return;
        }

        void check();
        void connect();
        void tests().then((status) => status.checkTestRuns());
    };

    void check();
    void connect();
    void tests().then((status) => status.checkTestRuns());
    window.addEventListener("focus", look);
    window.addEventListener("online", look);
    document.addEventListener("visibilitychange", look);
}
