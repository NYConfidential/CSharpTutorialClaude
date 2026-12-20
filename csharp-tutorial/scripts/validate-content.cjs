// Checks that public/content/curriculum.json and the module files in public/content/lessons/ agree.
// Run with: npm run validate:content
//
// Errors (exit code 1):
//   - a module's contentFile is missing or is not valid JSON
//   - a lesson or topic ID in curriculum.json has no matching node in the module file, or vice versa
//   - duplicate IDs, IDs that don't start with their parent's ID, wrong parentId or level
//   - subsections missing content fields, quiz questions without a stable ID or with a bad answerIndex
// Warnings:
//   - modules with no contentFile yet, and lesson files that no module points to

const fs = require("node:fs");
const path = require("node:path");

const contentDir = path.join(__dirname, "..", "public", "content");
const curriculumPath = path.join(contentDir, "curriculum.json");
const LEVELS = ["module", "lesson", "topic", "section", "subsection"];

const errors = [];
const warnings = [];

function readJson(file) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
        errors.push(`${path.relative(contentDir, file)}: ${e.code === "ENOENT" ? "file not found" : e.message}`);

        return null;
    }
}

function checkChildIds(where, parentId, items, seen) {
    items.forEach((item, i) => {
        if (typeof item.id !== "string" || !item.id) {
            errors.push(`${where}: item ${i + 1} under ${parentId} has no id`);

            return;
        }

        if (seen.has(item.id)) errors.push(`${where}: duplicate id ${item.id}`);
        seen.add(item.id);

        if (!item.id.startsWith(`${parentId}.`)) errors.push(`${where}: id ${item.id} should start with "${parentId}."`);
        if (typeof item.title !== "string" || !item.title.trim()) errors.push(`${where}: ${item.id} has no title`);
    });
}

function checkSubsection(file, node, quizIds) {
    const where = `${file} ${node.id}`;

    if (typeof node.explanation !== "string") errors.push(`${where}: explanation must be a string`);

    for (const key of ["codeExamples", "pitfalls", "quiz", "sources"]) {
        if (!Array.isArray(node[key])) errors.push(`${where}: ${key} must be an array`);
    }

    const ex = node.exercise;

    if (!ex || typeof ex.prompt !== "string" || typeof ex.starterCode !== "string" || !Array.isArray(ex.hints)) {
        errors.push(`${where}: exercise must have prompt, starterCode and hints`);
    }

    (Array.isArray(node.codeExamples) ? node.codeExamples : []).forEach((c, i) => {
        if (typeof c.code !== "string" || typeof c.title !== "string") {
            errors.push(`${where}: codeExamples[${i}] needs a title and code`);
        }
    });

    (Array.isArray(node.quiz) ? node.quiz : []).forEach((q, i) => {
        if (typeof q.id !== "string" || !q.id) {
            errors.push(`${where}: quiz[${i}] has no id`);
        } else if (quizIds.has(q.id)) {
            errors.push(`${where}: duplicate quiz id ${q.id}`);
        } else {
            quizIds.add(q.id);
        }

        if (
            !Array.isArray(q.options) ||
            !Number.isInteger(q.answerIndex) ||
            q.answerIndex < 0 ||
            q.answerIndex >= q.options.length
        ) {
            errors.push(`${where}: quiz[${i}] answerIndex must point into options`);
        }
    });

    (Array.isArray(node.sources) ? node.sources : []).forEach((s, i) => {
        if (!s.name || !s.url || !s.license) errors.push(`${where}: sources[${i}] needs name, url and license`);
    });
}

/** Walks a module file, checking structure, and returns a map of id → node. */
function walkModuleFile(file, root) {
    const nodes = new Map();
    const quizIds = new Set();

    function walk(node, parent, depth) {
        const expectedLevel = LEVELS[depth];

        const label = node && node.id ? node.id : `(node under ${parent ? parent.id : "root"})`;

        if (!node || typeof node.id !== "string" || !node.id) {
            errors.push(`${file}: ${label} has no id`);

            return;
        }

        if (nodes.has(node.id)) errors.push(`${file}: duplicate id ${node.id}`);
        nodes.set(node.id, node);

        if (node.level !== expectedLevel)
            errors.push(`${file}: ${node.id} has level "${node.level}", expected "${expectedLevel}"`);
        if (typeof node.title !== "string" || !node.title.trim()) errors.push(`${file}: ${node.id} has no title`);

        const expectedParent = parent ? parent.id : null;

        if (node.parentId !== expectedParent) {
            errors.push(
                `${file}: ${node.id} has parentId ${JSON.stringify(node.parentId)}, expected ${JSON.stringify(expectedParent)}`,
            );
        }

        if (parent && !node.id.startsWith(`${parent.id}.`))
            errors.push(`${file}: id ${node.id} should start with "${parent.id}."`);

        if (expectedLevel === "subsection") {
            checkSubsection(file, node, quizIds);
        } else if (!Array.isArray(node.children)) {
            errors.push(`${file}: ${node.id} (${expectedLevel}) must have a children array`);
        } else {
            node.children.forEach((child) => walk(child, node, depth + 1));
        }
    }

    walk(root, null, 0);

    return nodes;
}

function main() {
    const curriculum = readJson(curriculumPath);

    if (!curriculum) return;

    if (!Array.isArray(curriculum.modules)) {
        errors.push("curriculum.json: modules must be an array");

        return;
    }

    const moduleIds = new Set();
    const curriculumIds = new Set();
    const referencedFiles = new Set();

    for (const mod of curriculum.modules) {
        if (typeof mod.id !== "string" || !mod.id) {
            errors.push(`curriculum.json: a module has no id (title: ${mod.title})`);
            continue;
        }

        if (moduleIds.has(mod.id)) errors.push(`curriculum.json: duplicate module id ${mod.id}`);
        moduleIds.add(mod.id);

        const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];

        if (!Array.isArray(mod.lessons)) errors.push(`curriculum.json: module ${mod.id} must have a lessons array`);
        checkChildIds("curriculum.json", mod.id, lessons, curriculumIds);

        for (const lesson of lessons) {
            if (!Array.isArray(lesson.topics)) {
                errors.push(`curriculum.json: lesson ${lesson.id} must have a topics array`);
                lesson.topics = [];
            }

            checkChildIds("curriculum.json", lesson.id, lesson.topics, curriculumIds);
        }

        if (mod.contentFile === null || mod.contentFile === undefined) {
            warnings.push(`module ${mod.id} "${mod.title}" has no content file yet`);
            continue;
        }

        referencedFiles.add(path.normalize(mod.contentFile));

        const file = mod.contentFile;
        const root = readJson(path.join(contentDir, file));

        if (!root) continue;

        if (root.id !== mod.id) errors.push(`${file}: root id is ${root.id}, but curriculum.json points module ${mod.id} at it`);
        if (root.title !== mod.title) warnings.push(`${file}: title "${root.title}" differs from curriculum.json "${mod.title}"`);

        const nodes = walkModuleFile(file, root);

        // Every lesson and topic in the outline must exist in the file, at the right level and under the right parent.
        for (const lesson of lessons) {
            const items = [{ item: lesson, level: "lesson", parentId: mod.id }];

            lesson.topics.forEach((topic) => items.push({ item: topic, level: "topic", parentId: lesson.id }));

            for (const { item, level, parentId } of items) {
                const node = nodes.get(item.id);

                if (!node) {
                    errors.push(`curriculum.json: ${level} ${item.id} "${item.title}" has no matching node in ${file}`);
                } else if (node.level !== level || node.parentId !== parentId) {
                    errors.push(`curriculum.json: ${level} ${item.id} is a ${node.level} under ${node.parentId} in ${file}`);
                } else if (node.title !== item.title) {
                    warnings.push(`${item.id}: title "${item.title}" in curriculum.json differs from "${node.title}" in ${file}`);
                }
            }
        }

        // And the outline must list every lesson and topic the file has, so navigation shows all of it.
        for (const node of nodes.values()) {
            if ((node.level === "lesson" || node.level === "topic") && !curriculumIds.has(node.id)) {
                errors.push(`${file}: ${node.level} ${node.id} "${node.title}" is missing from curriculum.json`);
            }
        }
    }

    const lessonsDir = path.join(contentDir, "lessons");

    if (fs.existsSync(lessonsDir)) {
        for (const name of fs.readdirSync(lessonsDir).filter((n) => n.endsWith(".json"))) {
            if (!referencedFiles.has(path.normalize(`lessons/${name}`))) {
                warnings.push(`lessons/${name} is not referenced by any module in curriculum.json`);
            }
        }
    }
}

main();

for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✖ ${e}`);

if (errors.length > 0) {
    console.error(`\n✖ Content validation failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
    process.exit(1);
}
console.log(`✔ Content is valid (${warnings.length} warning(s)).`);
