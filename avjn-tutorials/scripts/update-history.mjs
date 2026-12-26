// Writes public/history.json, the list behind the Options window's "Update history" window, from the git log.
//
// Every commit that changes what a reader sees becomes an entry, newest first. Its plain-language title and detail come
// from scripts/update-history.json, else from "History-Title:" and "History-Detail:" lines in the commit message, else
// from the commit's subject. "History-Title: none" leaves a commit out.
//
// The deploy workflow runs this before the Azure build, which has no git history. Where git or the history is missing,
// an already written file is kept.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP = "avjn-tutorials";
/** The app folder's name before it was renamed; older commits still list their files under it. */
const OLD_APP = "csharp-tutorial";
const OUTPUT = fileURLToPath(new URL("../public/history.json", import.meta.url));
const TITLES = new URL("./update-history.json", import.meta.url);
const ALL = ["csharp", "react", "claude"];
/** The history starts here. */
const SINCE = "2026-12-23T00:00:00Z";

/** A file path as it reads under the current app folder. */
function renamed(file) {
    return file.startsWith(`${OLD_APP}/`) ? `${APP}/${file.slice(OLD_APP.length + 1)}` : file;
}

/** The tutorials a commit's files show in: none when a reader never sees any of them. */
function tutorialsTouched(files) {
    // Code widths are rebuilt whenever examples change, so they count only when nothing else does.
    const others = files.filter((file) => !file.startsWith(`${APP}/public/code-widths/`));
    const touched = new Set(others.flatMap(tutorialsOf));
    // Code widths are how the C# examples are formatted.
    if (touched.size === 0 && others.length < files.length) touched.add("csharp");
    return ALL.filter((id) => touched.has(id));
}

/** The tutorials one changed file shows in. */
function tutorialsOf(file) {
    const content = file.match(new RegExp(`^${APP}/public/content/(csharp|react|claude)/`));
    if (content) return [content[1]];

    // The last two are the files the Instructions window shows.
    const shared = [
        `${APP}/src/`,
        `${APP}/public/`,
        `${APP}/index.html`,
        "api/",
        `${APP}/docs/tutorial-rules.json`,
        "docs/rules.json",
    ];

    return shared.some((path) => file.startsWith(path)) ? ALL : [];
}

/** "Claude tutorial: add topics." reads as "Add topics". */
function cleanSubject(subject) {
    const text = subject.replace(/^[\w#. ]{1,30}:\s+/, "").replace(/\.$/, "");
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function trailer(body, name) {
    return body.match(new RegExp(`^${name}:[ \\t]*(.+)$`, "im"))?.[1].trim();
}

function readEntries() {
    const log = execFileSync(
        "git",
        ["log", "--no-merges", `--since=${SINCE}`, "--name-only", "--format=%x01%h%x02%cI%x02%s%x02%b%x02"],
        { stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 },
    ).toString();

    const written = JSON.parse(readFileSync(TITLES, "utf8"));

    return log
        .split("\x01")
        .filter(Boolean)
        .flatMap((record) => {
            const [version, date, subject, body, files] = record.split("\x02");
            const own = Object.entries(written).find(([hash]) => version.startsWith(hash))?.[1] ?? {};
            const tutorials = own.tutorials ?? tutorialsTouched(files.split("\n").filter(Boolean).map(renamed));
            const title = own.title ?? trailer(body, "History-Title") ?? cleanSubject(subject);
            const detail = own.detail ?? trailer(body, "History-Detail");

            if (own.hidden || title.toLowerCase() === "none" || tutorials.length === 0) return [];
            return [{ version, date, title, tutorials, ...(detail && { detail }) }];
        })
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export function writeUpdateHistory() {
    let entries = [];
    try {
        entries = readEntries();
    } catch (error) {
        // A mistake in the titles file should stop the build; no git should not.
        if (error instanceof SyntaxError) throw error;
    }

    if (entries.length > 0 || !existsSync(OUTPUT)) {
        writeFileSync(OUTPUT, JSON.stringify({ entries }));
    }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
    writeUpdateHistory();
}
