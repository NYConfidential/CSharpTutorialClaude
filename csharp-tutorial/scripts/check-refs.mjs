// Fails when text a reader sees writes a place as anything but its badge path ("M9.L3"): as a bare number ("9.3.3.2"),
// in words ("lesson 9.3") or with wrong casing or spacing ("M9 L3", "SS2"). Also lists the references that name no
// place, which the app can't link. Run with: npm run validate:content

import fs from "node:fs";
import path from "node:path";

import { badgePath, parseRefs } from "../src/features/refs/parseRefs.ts";

const contentRoot = path.join(import.meta.dirname, "..", "public", "content");
/** Fields that are not prose the app shows with links. */
const NOT_PROSE = new Set(["id", "parentId", "topicId", "relatedIds", "code", "starterCode", "expectedOutput", "sources"]);
/** The fields whose references the app turns into links. */
const PROSE = new Set(["explanation", "pitfalls", "prompt", "goal", "answer", "keyPoints"]);

/** Keys that hold no text of ours: IDs, and the names and addresses of sources and libraries. */
const NOT_SHOWN = new Set([
    "id",
    "parentId",
    "topicId",
    "relatedIds",
    "contentFile",
    "quizFile",
    "interviewFile",
    "sources",
    "code",
    "starterCode",
    "expectedOutput",
]);

/** Numbers reviewed by hand that look like a place and aren't one, with the text around them. */
const NOT_A_PATH = ["(3.3.8)"]; // a WCAG success criterion

const WORDED = /\b(?:modules?|lessons?|topics?|sections?|subsections?) \d+(?:\.\d+)*/gi;
const BADGE_CHAIN = /(?<![\w.])[Mm]\d+(?:(?: ?[.›>/-] ?| )(?:SS|Ss|ss|[LTSlts])\d+)+(?!\w)/g;
const BADGE_PATH = /^M\d+(?:\.L\d+(?:\.T\d+(?:\.S\d+(?:\.Ss\d+)?)?)?)?$/;
const BAD_SS = /(?<![\w.])(?:SS|ss)\d+(?!\w)/g;
const NUMBER = /(?<![\w.^~@=-])\d+(?:\.\d+){1,4}(?![\w-]|\.\d)/g;
/** Words that introduce a place; before a version number they're rare. */
const POINTS_AT = /\b(?:see|covered in|described in|explained in|shown in|discussed in|back to|as in)\s$/i;

const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const broken = [];
const wrong = [];

/** A number is a place when it names one and can't be a version: four parts or more, or introduced as a place. */
function checkWriting(text, where, ids) {
    const report = (found) => wrong.push(`${where}: "${found}"`);

    for (const [found] of text.matchAll(WORDED)) report(found);
    for (const [found] of text.matchAll(BAD_SS)) report(found);

    for (const [found] of text.matchAll(BADGE_CHAIN)) {
        if (!BADGE_PATH.test(found)) report(found);
    }

    for (const match of text.matchAll(NUMBER)) {
        const [found] = match;
        const before = text.slice(0, match.index);
        const after = text.slice(match.index + found.length);
        const asPlace = found.split(".").length > 3 || POINTS_AT.test(before) || (before.endsWith("(") && after.startsWith(")"));
        const reviewed = NOT_A_PATH.some((known) => text.includes(known) && known.includes(found));

        if (ids.has(found) && asPlace && !reviewed) report(found);
    }
}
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

    const checkShown = (value, where) => {
        if (typeof value === "string") {
            checkWriting(value, where, ids);
        } else if (value && typeof value === "object") {
            for (const [key, child] of Object.entries(value)) {
                if (!NOT_SHOWN.has(key)) checkShown(child, where);
            }
        }
    };

    for (const file of [...files, path.join(dir, "curriculum.json")]) {
        checkShown(json(file), path.relative(contentRoot, file));
    }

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

// The app's own strings: the Update history titles, and the source without its comments.
const appRoot = path.join(import.meta.dirname, "..");

for (const [hash, entry] of Object.entries(json(path.join(appRoot, "scripts", "update-history.json")))) {
    checkWriting(`${entry.title ?? ""}\n${entry.detail ?? ""}`, `update-history.json ${hash}`, new Set());
}

for (const name of fs.readdirSync(path.join(appRoot, "src"), { recursive: true })) {
    if (!/\.tsx?$/.test(name)) continue;

    const source = fs.readFileSync(path.join(appRoot, "src", name), "utf8");
    checkWriting(source.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, ""), `src/${name}`, new Set());
}

console.log(`cross-references: ${linked} name a place that exists, ${broken.length} don't`);

// A warning, not an error: the app shows such a reference as plain text.
if (broken.length) {
    console.warn(broken.join("\n"));
}

if (wrong.length) {
    console.error(`${wrong.length} places aren't written as badge paths, such as M9.L3:\n${wrong.join("\n")}`);
    process.exit(1);
}
