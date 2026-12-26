// Formats the C# code examples and type definitions in public/content with CSharpier, the way Prettier formats the app's
// own code.
// Run with: npm run format:csharp        (rewrites the content files and public/code-widths)
//      or:  npm run format:csharp:check  (exit code 1 when a snippet or a width file is not up to date)
//      Add --report to list every end-of-line comment that was moved, and the output comments that were judged by
//      their wording rather than by "Output": npm run format:csharp -- --report
//
// Needs the .NET 10 SDK. The first run restores CSharpier from dotnet-tools.json.
// A snippet is C# when its "language" is "csharp". Quiz code and an exercise's starter code have no "language": they
// are C# in a tutorial whose codeLanguage in src/app/tutorials.json is "csharp".
// A snippet that does not parse is left as it is and listed as a warning.
//
// Before CSharpier, scripts/move-comments.cs puts each comment that explains a line on its own line above it, at the
// same indent, and leaves output comments ("// Output 1: Hello") at the end of their line, where Options > Code >
// Output comments places them. A comment it cannot place is listed as a warning.
//
// The content files hold the code at BASE_WIDTH. Options > Code lets the reader pick another width, from MIN_WIDTH to
// MAX_WIDTH, and the app then shows each snippet as CSharpier prints it at that width. Those versions are written to
// public/code-widths/<width>.json, one file per width, which the app loads only when that width is chosen. Each file
// holds only the snippets that come out different from the content files, keyed by codeKey() of the content's code.

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

/** Narrower than the app's own code, so the boxes need less wrapping on phones and tablets. */
const BASE_WIDTH = 80;
/** The widths Options > Code offers; keep in step with CODE_WIDTH_MIN, _MAX and _STEP in fontSettingsSlice.ts. */
const MIN_WIDTH = 40;
const MAX_WIDTH = 120;
const WIDTH_STEP = 4;

const OTHER_WIDTHS = Array.from(
    { length: (MAX_WIDTH - MIN_WIDTH) / WIDTH_STEP + 1 },
    (_, i) => MIN_WIDTH + i * WIDTH_STEP,
).filter((width) => width !== BASE_WIDTH);

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(root, "public", "content");
const widthsDir = path.join(root, "public", "code-widths");
const check = process.argv.includes("--check");
const fullReport = process.argv.includes("--report");

function jsonFiles(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            return jsonFiles(full);
        }
        return entry.name.endsWith(".json") ? [full] : [];
    });
}

/** Every C# snippet in the tree, as the object that holds it and the name of its field. */
function snippetHolders(node, plainIsCSharp, found = []) {
    if (Array.isArray(node)) {
        node.forEach((child) => snippetHolders(child, plainIsCSharp, found));
    } else if (node && typeof node === "object") {
        if (typeof node.code === "string" && (node.language === "csharp" || (plainIsCSharp && node.language === undefined))) {
            found.push({ holder: node, field: "code" });
        }
        if (plainIsCSharp && typeof node.starterCode === "string" && node.starterCode.trim() !== "") {
            found.push({ holder: node, field: "starterCode" });
        }
        Object.values(node).forEach((child) => snippetHolders(child, plainIsCSharp, found));
    }
    return found;
}

/**
 * A short key for a snippet's code: the 32-bit FNV-1a hash of its UTF-16 code units, in hex. The app computes the
 * same key in src/features/lessons/codeWidths.ts to find a snippet in a width file, so the two must stay the same.
 */
export function codeKey(code) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < code.length; i++) {
        hash ^= code.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
}

const isCommentLine = (line) => line.trimStart().startsWith("//");

/**
 * CSharpier puts a blank line above a comment that sits on its own line after a statement, which parts an
 * "// Output N:" comment from the line it belongs to. Takes out each blank line above a comment that the original
 * did not have. Comments keep their order, so the nth comment line of the result is the nth of the original.
 */
function keepCommentSpacing(original, formatted) {
    const before = original.split("\n");

    const hadBlankAbove = before
        .map((line, i) => [line, i])
        .filter(([line]) => isCommentLine(line))
        .map(([, i]) => i > 0 && before[i - 1].trim() === "");

    const after = formatted.split("\n");
    if (after.filter(isCommentLine).length !== hadBlankAbove.length) {
        return formatted;
    }
    const result = [];
    let comment = 0;
    for (const line of after) {
        if (isCommentLine(line)) {
            if (!hadBlankAbove[comment] && result.length > 1 && result.at(-1).trim() === "") {
                result.pop();
            }
            comment++;
        }
        result.push(line);
    }
    return result.join("\n");
}

/**
 * Formats every code at one width with CSharpier, keeping the comment spacing of the code it started from. A code that
 * does not parse comes back as it was. Returns the formatted codes and the indexes of those that do not parse.
 */
function formatAll(codes, width) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), "format-csharp-"));
    try {
        fs.writeFileSync(path.join(work, ".csharpierrc.json"), JSON.stringify({ printWidth: width }));
        codes.forEach((code, i) => fs.writeFileSync(path.join(work, `${i}.cs`), `${code}\n`));

        // CSharpier reports a snippet that does not parse on stderr and still formats the rest.
        const result = spawnSync("dotnet", ["csharpier", "format", work], { cwd: root, encoding: "utf8" });
        if (result.error) {
            throw result.error;
        }
        const log = `${result.stdout}${result.stderr}`;
        const failed = [...log.matchAll(/^Error .*?(\d+)\.cs - /gm)].map((match) => Number(match[1]));

        const formatted = codes.map((code, i) => {
            const printed = fs
                .readFileSync(path.join(work, `${i}.cs`), "utf8")
                .replace(/\r\n/g, "\n")
                .replace(/\n$/, "");

            return keepCommentSpacing(code, printed);
        });

        return { formatted, failed };
    } finally {
        fs.rmSync(work, { recursive: true, force: true });
    }
}

/**
 * Runs scripts/move-comments.cs on every code, which moves the comments that explain a line above it. Returns the
 * codes, changed or not, and the tool's report: one entry for each end-of-line comment it found.
 */
function moveComments(codes) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), "move-comments-"));
    try {
        codes.forEach((code, i) => fs.writeFileSync(path.join(work, `${i}.cs`), `${code}\n`));

        const result = spawnSync("dotnet", ["run", path.join("scripts", "move-comments.cs"), "--", work], {
            cwd: root,
            encoding: "utf8",
        });

        if (result.error) {
            throw result.error;
        }
        if (result.status !== 0) {
            throw new Error(`scripts/move-comments.cs failed:\n${result.stdout}${result.stderr}`);
        }

        const report = result.stdout
            .split(/\r?\n/)
            .filter((line) => line.startsWith("comment\t"))
            .map((line) => {
                const [, action, file, lineNumber, reason, code, comment] = line.split("\t");
                return { action, index: Number(file.replace(/\.cs$/, "")), line: Number(lineNumber), reason, code, comment };
            });

        const moved = codes.map((code, i) =>
            fs
                .readFileSync(path.join(work, `${i}.cs`), "utf8")
                .replace(/\r\n/g, "\n")
                .replace(/\n$/, ""),
        );

        return { moved, report };
    } finally {
        fs.rmSync(work, { recursive: true, force: true });
    }
}

async function prettierJson(file, data) {
    const options = { ...(await prettier.resolveConfig(file)), filepath: file };
    return prettier.format(JSON.stringify(data), options);
}

const tutorials = JSON.parse(fs.readFileSync(path.join(root, "src", "app", "tutorials.json"), "utf8"));

const files = tutorials.flatMap(({ id, codeLanguage }) =>
    jsonFiles(path.join(contentDir, id)).map((file) => {
        const text = fs.readFileSync(file, "utf8");
        return { file, text, data: JSON.parse(text), plainIsCSharp: codeLanguage === "csharp" };
    }),
);

/** A C# tutorial's types.json holds each library type's definition as a plain string, keyed by the type's name. */
function holders({ file, data, plainIsCSharp }) {
    return plainIsCSharp && path.basename(file) === "types.json"
        ? Object.keys(data).map((field) => ({ holder: data, field }))
        : snippetHolders(data, plainIsCSharp);
}

const snippets = files.flatMap((entry) => holders(entry).map((found) => ({ entry, ...found })));

execFileSync("dotnet", ["tool", "restore"], { cwd: root, stdio: "pipe" });

// Explanatory comments above their line, then the content files at the base width.
const comments = moveComments(snippets.map(({ holder, field }) => holder[field]));

const where = (index, line) =>
    `${path.relative(root, snippets[index].entry.file)}: line ${line} of "${snippets[index].holder[snippets[index].field].split("\n")[0]}"`;

for (const found of comments.report) {
    if (found.action === "left") {
        console.warn(`⚠ Comment not moved, ${found.reason}: ${where(found.index, found.line)}: ${found.code} ${found.comment}`);
    } else if (fullReport && (found.action === "moved" || found.reason !== "")) {
        const why = found.reason === "" ? "" : ` (${found.reason})`;
        console.log(
            `${found.action === "moved" ? "↑ Moved" : "· Kept"}${why}: ${where(found.index, found.line)}: ${found.code} ${found.comment}`,
        );
    }
}
const moved = comments.report.filter((found) => found.action === "moved");
const outputsMoved = moved.filter((found) => found.reason.startsWith("an output comment")).length;
if (moved.length > outputsMoved) {
    console.log(`↑ Moved ${moved.length - outputsMoved} explanatory end-of-line comments above their line`);
}
if (outputsMoved > 0) {
    console.log(`↑ Moved ${outputsMoved} output comments from a closing brace back to the line that prints`);
}

const base = formatAll(comments.moved, BASE_WIDTH);

for (const i of base.failed) {
    const { entry, holder, field } = snippets[i];
    const firstLine = holder[field].split("\n")[0];
    const what = field === "starterCode" ? "starter code" : "code";
    console.warn(`⚠ Not formatted, ${what} does not parse: ${path.relative(root, entry.file)}: ${firstLine}`);
}

const unformatted = new Set();
snippets.forEach(({ entry, holder, field }, i) => {
    if (base.formatted[i] !== holder[field]) {
        holder[field] = base.formatted[i];
        unformatted.add(entry);
    }
});

// The other widths, each from the content's code, without the snippets that do not parse or print the same.
const baseFailed = new Set(base.failed);
const keyed = new Map();
base.formatted.forEach((code, i) => {
    if (!baseFailed.has(i)) {
        keyed.set(codeKey(code), code);
    }
});
if (new Set(base.formatted.filter((_, i) => !baseFailed.has(i))).size !== keyed.size) {
    throw new Error("Two different snippets have the same codeKey; change codeKey here and in codeWidths.ts");
}
const keys = [...keyed.keys()];
const baseCodes = [...keyed.values()];

const staleWidths = [];
const widthFiles = [];
for (const width of OTHER_WIDTHS) {
    const { formatted } = formatAll(baseCodes, width);
    const variants = {};
    formatted.forEach((code, i) => {
        if (code !== baseCodes[i]) {
            variants[keys[i]] = code;
        }
    });
    const file = path.join(widthsDir, `${width}.json`);
    const text = await prettierJson(file, variants);
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (text !== current) {
        staleWidths.push(file);
        widthFiles.push({ file, text });
    }
}

if (check) {
    for (const entry of unformatted) {
        console.error(`✖ C# not formatted: ${path.relative(root, entry.file)}`);
    }
    for (const file of staleWidths) {
        console.error(`✖ Code width file not up to date: ${path.relative(root, file)}`);
    }
    if (unformatted.size > 0 || staleWidths.length > 0) {
        console.error("Run: npm run format:csharp");
        process.exit(1);
    }
    console.log("✔ C# examples are formatted");
} else {
    for (const entry of unformatted) {
        fs.writeFileSync(entry.file, await prettierJson(entry.file, entry.data));
    }
    fs.mkdirSync(widthsDir, { recursive: true });
    for (const { file, text } of widthFiles) {
        fs.writeFileSync(file, text);
    }
    console.log(`✔ Formatted C# in ${unformatted.size} of ${files.length} content files`);
    console.log(`✔ Wrote ${widthFiles.length} of ${OTHER_WIDTHS.length} code width files`);
}
