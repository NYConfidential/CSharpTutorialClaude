import { newerVersionDeployed } from "../../app/updateCheck";
import { Tag } from "../../components/Tag";
import { useEffect, useState } from "react";

interface HistoryEntry {
    version: string;
    date: string;
    title: string;
    tutorials: string[];
    detail?: string;
}

const TUTORIAL_NAMES: Record<string, string> = { csharp: "C#", react: "React", claude: "Claude" };

/** In the reader's own time zone. */
const DATE_FORMAT = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
});

/** What each deploy changed, newest first, under the version this page is on. */
export function UpdateHistoryPanel() {
    // Undefined while loading, null when the list could not be read.
    const [entries, setEntries] = useState<HistoryEntry[] | null>();
    const [pending, setPending] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            try {
                const response = await fetch(`${import.meta.env.BASE_URL}history.json`, {
                    cache: "no-store",
                    signal: controller.signal,
                });

                if (!response.ok) throw new Error(response.statusText);
                const history = (await response.json()) as { entries: HistoryEntry[] };
                setEntries(history.entries);
            } catch {
                if (!controller.signal.aborted) setEntries(null);
            }
        };

        void load();
        void newerVersionDeployed().then(setPending);
        return () => controller.abort();
    }, []);

    return (
        <Tag name="UpdateHistoryPanel">
            <div className="update-history">
                <p className="update-history-current" role="status">
                    You are on version <strong>{__APP_VERSION__}</strong>
                    {pending && " (update pending)"}
                </p>

                {entries === undefined && <p>Loading…</p>}
                {entries === null && <p>The update history couldn't be loaded.</p>}
                {entries?.length === 0 && <p>No updates to show.</p>}

                {!!entries?.length && (
                    <ol aria-label="Updates, newest first">
                        {entries.map((entry) => (
                            <Tag key={entry.version} name="Entry">
                                <li>
                                    <time dateTime={entry.date}>{DATE_FORMAT.format(new Date(entry.date))}</time>
                                    <span className="update-history-title">{entry.title}</span>
                                    <span className="update-history-meta">
                                        {entry.tutorials.map((id) => TUTORIAL_NAMES[id] ?? id).join(", ")} ·{" "}
                                        <code>{entry.version}</code>
                                    </span>
                                    {entry.detail && <span>{entry.detail}</span>}
                                </li>
                            </Tag>
                        ))}
                    </ol>
                )}
            </div>
        </Tag>
    );
}
