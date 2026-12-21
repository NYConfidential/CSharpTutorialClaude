// Formats the C# code examples in public/content with CSharpier, the way Prettier formats the app's own code.
// Run with: npm run format:csharp        (rewrites the content files)
//      or:  npm run format:csharp:check  (exit code 1 when a snippet is not formatted)
//
// Needs the .NET SDK. The first run restores CSharpier from dotnet-tools.json.
// A snippet is C# when its "language" is "csharp", or when it has no "language" (quiz and interview code is plain C#).
// A snippet that does not parse is left as it is and listed as a warning.

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

/** Narrower than the app's own code, so the boxes need less wrapping on phones and tablets. */
const PRINT_WIDTH = 80;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(root, "public", "content");
const check = process.argv.includes("--check");

function jsonFiles(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            return jsonFiles(full);
        }
        return entry.name.endsWith(".json") ? [full] : [];
    });
}

/** Every object in the tree that holds a C# snippet. */
function snippetHolders(node, found = []) {
    if (Array.isArray(node)) {
        node.forEach((child) => snippetHolders(child, found));
    } else if (node && typeof node === "object") {
        if (typeof node.code === "string" && (node.language === "csharp" || node.language === undefined)) {
            found.push(node);
        }
        Object.values(node).forEach((child) => snippetHolders(child, found));
    }
    return found;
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

const files = jsonFiles(contentDir).map((file) => {
    const text = fs.readFileSync(file, "utf8");
    return { file, text, data: JSON.parse(text) };
});

const snippets = files.flatMap((entry) => snippetHolders(entry.data).map((holder) => ({ entry, holder })));

const work = fs.mkdtempSync(path.join(os.tmpdir(), "format-csharp-"));
try {
    fs.writeFileSync(path.join(work, ".csharpierrc.json"), JSON.stringify({ printWidth: PRINT_WIDTH }));
    snippets.forEach(({ holder }, i) => fs.writeFileSync(path.join(work, `${i}.cs`), `${holder.code}\n`));

    execFileSync("dotnet", ["tool", "restore"], { cwd: root, stdio: "pipe" });
    // CSharpier reports a snippet that does not parse on stderr and still formats the rest.
    const result = spawnSync("dotnet", ["csharpier", "format", work], { cwd: root, encoding: "utf8" });
    if (result.error) {
        throw result.error;
    }
    const log = `${result.stdout}${result.stderr}`;
    for (const match of log.matchAll(/^Error .*?(\d+)\.cs - /gm)) {
        const { entry, holder } = snippets[Number(match[1])];
        const firstLine = holder.code.split("\n")[0];
        console.warn(`⚠ Not formatted, does not parse: ${path.relative(root, entry.file)}: ${firstLine}`);
    }

    const unformatted = new Set();
    snippets.forEach(({ entry, holder }, i) => {
        const formatted = fs
            .readFileSync(path.join(work, `${i}.cs`), "utf8")
            .replace(/\r\n/g, "\n")
            .replace(/\n$/, "");

        const code = keepCommentSpacing(holder.code, formatted);
        if (code !== holder.code) {
            holder.code = code;
            unformatted.add(entry);
        }
    });

    if (check) {
        for (const entry of unformatted) {
            console.error(`✖ C# not formatted: ${path.relative(root, entry.file)}`);
        }
        if (unformatted.size > 0) {
            console.error("Run: npm run format:csharp");
            process.exit(1);
        }
        console.log("✔ C# examples are formatted");
    } else {
        for (const entry of unformatted) {
            const options = { ...(await prettier.resolveConfig(entry.file)), filepath: entry.file };
            fs.writeFileSync(entry.file, await prettier.format(JSON.stringify(entry.data), options));
        }
        console.log(`✔ Formatted C# in ${unformatted.size} of ${files.length} content files`);
    }
} finally {
    fs.rmSync(work, { recursive: true, force: true });
}
