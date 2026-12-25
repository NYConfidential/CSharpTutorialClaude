/**
 * TEMPORARY, to track down the app freezing on a phone. The freeze log's records, which the worker writes and Options
 * reads. To remove the log: delete this folder, its start in main.tsx and FreezeLogSection in FontSettingsPanel.tsx.
 */

export interface LogLine {
    at: number;
    text: string;
}

export interface Session {
    /** When the app loaded, which also names the record. */
    id: number;
    device: string;
    /** The latest taps and Back presses, oldest first. */
    taps: LogLine[];
    /** Freezes, slow spots and errors, oldest first. */
    problems: LogLine[];
}

const DB = "tutorial:freeze-log";
const STORE = "sessions";
const KEPT = 8;

function open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function done<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

let database: Promise<IDBDatabase> | null = null;

async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    database ??= open();
    return (await database).transaction(STORE, mode).objectStore(STORE);
}

export async function saveSession(session: Session): Promise<void> {
    await done((await store("readwrite")).put(session));
}

async function readSessions(): Promise<Session[]> {
    return done((await store("readonly")).getAll() as IDBRequest<Session[]>);
}

/** Drops old visits, those with nothing wrong in them first. */
export async function pruneSessions(): Promise<void> {
    const oldestFirst = await readSessions();
    const byWorth = [...oldestFirst.filter((s) => !s.problems.length), ...oldestFirst.filter((s) => s.problems.length)];
    const target = await store("readwrite");

    for (const session of byWorth.slice(0, Math.max(0, byWorth.length - KEPT))) {
        target.delete(session.id);
    }
}

const time = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour12: false });

/** The whole log as text to paste, the latest visit first. */
export function formatLog(sessions: Session[]): string {
    const visits = [...sessions]
        .sort((a, b) => b.id - a.id)
        .map((session) =>
            [
                `== Opened ${new Date(session.id).toLocaleString("en-US")}`,
                session.device,
                "Problems:",
                ...(session.problems.length ? session.problems.map((p) => `  ${time(p.at)} ${p.text}`) : ["  none"]),
                "Taps:",
                ...session.taps.map((t) => `  ${time(t.at)} ${t.text}`),
            ].join("\n"),
        );

    return ["Freeze log", ...visits].join("\n\n");
}

export async function readLog(): Promise<string> {
    try {
        return formatLog(await readSessions());
    } catch (error) {
        return `Freeze log could not be read: ${String(error)}`;
    }
}
