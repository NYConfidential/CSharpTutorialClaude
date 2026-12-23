/** How often an open page asks whether a newer version has been deployed. */
const CHECK_EVERY_MS = 5 * 60 * 1000;

const MARKER = " (update pending)";

/** The version the site serves now, from the version.json the build writes. */
async function deployedVersion(): Promise<string | undefined> {
    const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: "no-store" });

    if (!response.ok) return undefined;

    const { version } = (await response.json()) as { version?: string };
    return version;
}

/**
 * Marks the tab's title once the site has been deployed again since this page loaded, so the reader knows that a
 * refresh shows the latest changes. It never reloads the page itself; the refresh loads the plain title again.
 */
export function watchForUpdate(): void {
    let pending = false;

    const check = async () => {
        if (pending || document.hidden) return;

        try {
            const version = await deployedVersion();

            // Another check may have marked the title while this one was waiting.
            if (!pending && version && version !== __APP_VERSION__) {
                pending = true;
                document.title += MARKER;
            }
        } catch {
            // Offline, or no version.json (as on the development server): the next check tries again.
        }
    };

    void check();
    window.setInterval(() => void check(), CHECK_EVERY_MS);
    window.addEventListener("focus", () => void check());
    document.addEventListener("visibilitychange", () => void check());
}
