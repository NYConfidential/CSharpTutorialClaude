import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { defineConfig } from "vite";

/** Runs a git command, or returns undefined where git or the history is missing. */
function git(args: string): string | undefined {
    try {
        return (
            execSync(`git ${args}`, { stdio: ["ignore", "pipe", "ignore"] })
                .toString()
                .trim() || undefined
        );
    } catch {
        return undefined;
    }
}

// The version shown under the header: the commit count, which goes up with every change, and the short commit hash.
// The deploy workflow passes APP_VERSION in, because the Azure build may run without the git history.
const appVersion =
    process.env.APP_VERSION ||
    (() => {
        const count = git("rev-list --count HEAD");
        const hash = git("rev-parse --short HEAD");
        return count && hash ? `v${count} · ${hash}` : "dev";
    })();

// When this build was made, in UTC; the page shows it in the reader's own time zone.
const buildTime = process.env.APP_BUILD_TIME || new Date().toISOString();

// https://vite.dev/config/
export default defineConfig({
    devtools: {
        // Remove this `apply` property to enable devtools for build as well
        apply: "serve",
    },
    define: {
        __APP_VERSION__: JSON.stringify(appVersion),
        __BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        strictPort: true,
        open: false,
    },
});
