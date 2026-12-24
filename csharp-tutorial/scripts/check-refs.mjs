// Lists the cross-references in a tutorial's prose that name no place, which the app can't link.
// Run with: npm run validate:content

import fs from "node:fs";
import path from "node:path";

import { badgePath, parseRefs } from "../src/features/refs/parseRefs.ts";

const contentRoot = path.join(import.meta.dirname, "..", "public", "content");
/** Fields that are not prose the app shows with links. */
const NOT_PROSE = new Set(["id", "parentId", "topicId", "relatedIds", "code", "starterCode", "expectedOutput", "sources"]);
/** The fields whose references the app turns into links. */
const PROSE = new Set(["explanation", "pitfalls", "prompt", "goal", "answer", "keyPoints"]);

const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const broken = [];
let linked = 0;

for (const { id: tutorial } of json(path.join(import.meta.dirname, "..", "src", "app", "tutorials.json"))) {
    const dir = path.join(contentRoot, tutorial);
    const ids = new Set();

    const files = ["lessons", "quizzes", "interview"].flatMap((folder) =>
        fs.existsSync(path.join(dir, folder))
            ? fs.readdirSync(path.join(dir, folder)).map((name) => path.join(dir, folder, name))
            : [],
    );

    const collect = (node) => {
        ids.add(node.id);
        node.children?.forEach(collect);
    };

    files.filter((file) => file.includes(`${path.sep}lessons${path.sep}`)).forEach((file) => collect(json(file)));

    const check = (value, field, where) => {
        if (typeof value === "string") {
            if (!PROSE.has(field)) return;

            for (const piece of parseRefs(value)) {
                if (typeof piece === "string") continue;
                if (ids.has(piece.id)) linked++;
                else broken.push(`${where}: ${badgePath(piece.id)} (${field})`);
            }
        } else if (value && typeof value === "object") {
            for (const [key, child] of Object.entries(value)) {
                if (!NOT_PROSE.has(key)) check(child, Array.isArray(value) ? field : key, where);
            }
        }
    };

    for (const file of files) check(json(file), "", path.relative(contentRoot, file));
}

console.log(`cross-references: ${linked} name a place that exists, ${broken.length} don't`);

// A warning, not an error: the app shows such a reference as plain text.
if (broken.length) {
    console.warn(broken.join("\n"));
}
