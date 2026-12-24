// Checks each tutorial listed in src/app/tutorials.json: that its curriculum.json and module files, in
// public/content/<id>/, agree.
// Run with: npm run validate:content
//
// Errors (exit code 1):
//   - a module's contentFile is missing or is not valid JSON
//   - a lesson or topic ID in curriculum.json has no matching node in the module file, or vice versa
//   - duplicate IDs, IDs that don't start with their parent's ID, wrong parentId or level
//   - subsections missing content fields, quiz questions without a stable ID or with a bad answerIndex
//   - quiz and interview files (quizFile, interviewFile): see checkQuizFile and checkInterviewFile below; every
//     question needs a stable ID, a correct answer, an explanation, and relatedIds that exist in the module
//   - a comment at the end of a line of code in an example that isn't C# (XML, shell, text): a comment that explains
//     code goes on its own line above it. C# examples are checked by npm run format:csharp:check instead.
//   - a lesson without a goal, the sentence its overview page shows
//   - in a tutorial with topicPractice, a quiz or interview question whose topicId isn't a topic of the module, or a
//     topic left without a quiz or questions in a module's file; in other tutorials, any topicId
//   - a module marked outlineOnly that has written lessons, or one that isn't and has none
// Warnings:
//   - modules with no contentFile, quizFile or interviewFile yet, and content files that no module points to
//   - quiz counts or lengths outside the ranges docs/CONTENT-GUIDE.md recommends

const fs = require("node:fs");
const path = require("node:path");

const tutorials = require("../src/app/tutorials.json");
const contentRoot = path.join(__dirname, "..", "public", "content");
/** The folder of the tutorial being checked. */
let contentDir = contentRoot;
const LEVELS = ["module", "lesson", "topic", "section", "subsection"];

/** Each tutorial's types.json and descriptions.json, read once. */
const definitions = {};
const errors = [];
const warnings = [];

function readJson(file) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
        errors.push(`${path.relative(contentRoot, file)}: ${e.code === "ENOENT" ? "file not found" : e.message}`);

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

/**
 * How a comment at the end of a line looks in each language that isn't C#: "<!-- ... -->" in XML, "# ..." in a shell,
 * "// ..." in plain text such as a compiler error listing. Only C#'s output comments ("// Output 1: Hello") may sit
 * at the end of a line; Options > Code > Output comments places those. Every other comment goes above its line.
 */
const END_COMMENT = {
    xml: /^\s*(\S.*?)\s*(<!--(?:(?!-->).)*-->)\s*$/,
    bash: /^\s*(\S.*?)\s+(#\s.*?)\s*$/,
    shell: /^\s*(\S.*?)\s+(#\s.*?)\s*$/,
    text: /^\s*(\S.*?)\s+(\/\/.*?)\s*$/,
    json: /^\s*(\S.*?)\s+(\/\/.*?)\s*$/,
};

/** The comment that ends this line of code, or null; a "#" or "//" inside quotes, as in a URL, is not one. */
function endOfLineComment(line, language) {
    const match = END_COMMENT[language]?.exec(line);
    if (!match) return null;
    const [, code, comment] = match;
    const openQuote = (code.match(/"/g) || []).length % 2 === 1 || (code.match(/'/g) || []).length % 2 === 1;
    return openQuote || code.includes("<!--") ? null : comment;
}

function checkSubsection(file, node, quizIds) {
    const where = `${file} ${node.id}`;

    if (typeof node.explanation !== "string") errors.push(`${where}: explanation must be a string`);
    if (node.basic !== undefined && typeof node.basic !== "boolean") errors.push(`${where}: basic must be true or false`);

    for (const key of ["codeExamples", "pitfalls", "quiz", "sources"]) {
        if (!Array.isArray(node[key])) errors.push(`${where}: ${key} must be an array`);
    }

    if (node.declarations !== undefined) {
        const list = Array.isArray(node.declarations) ? node.declarations : [null];

        const file_ = path.join(contentDir, "types.json");
        definitions[file_] ??= fs.existsSync(file_) ? (readJson(file_) ?? {}) : {};
        const written = (d) => d.code || definitions[file_][d.namespace ? `${d.namespace}.${d.type}` : d.type];

        if (list.some((d) => !d || !d.type || !written(d) || !["csharp", "typescript"].includes(d.language))) {
            errors.push(
                `${where}: declarations must each have a type, a language ("csharp" or "typescript") and code, ` +
                    `here or in types.json`,
            );
        }

        const about = path.join(contentDir, "descriptions.json");
        definitions[about] ??= fs.existsSync(about) ? (readJson(about) ?? {}) : {};

        for (const d of list.filter((d) => d?.type)) {
            const key = d.namespace ? `${d.namespace}.${d.type}` : d.type;
            if (!definitions[about][key]) errors.push(`${where}: descriptions.json has no description of ${key}`);
        }
    }

    const ex = node.exercise;

    if (!ex || typeof ex.prompt !== "string" || typeof ex.starterCode !== "string" || !Array.isArray(ex.hints)) {
        errors.push(`${where}: exercise must have prompt, starterCode and hints`);
    }

    (Array.isArray(node.codeExamples) ? node.codeExamples : []).forEach((c, i) => {
        if (typeof c.code !== "string" || typeof c.title !== "string") {
            errors.push(`${where}: codeExamples[${i}] needs a title and code`);
            return;
        }
        c.code.split("\n").forEach((line, n) => {
            const comment = endOfLineComment(line, c.language);
            if (comment) {
                errors.push(
                    `${where}: codeExamples[${i}] line ${n + 1} ends with the comment ${comment}; ` +
                        "put it on its own line above the code it explains",
                );
            }
        });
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

const QUESTION_KINDS = ["single", "multiple", "trueFalse", "output", "bug"];
const assessmentIds = new Set();
/** Modules still waiting for a quizFile or interviewFile, reported as one warning each rather than one per module. */
let missingAssessments = { quizFile: [], interviewFile: [] };

/** Whether the tutorial being checked gives each topic its own quiz and interview questions. */
let topicPractice = false;
/** Whether all of its modules do; a single module can be marked topicPractice in curriculum.json instead. */
let tutorialPractice = false;

/** Each entry names its topic, and every topic of the module has at least one; or no entry names a topic. */
function checkTopicIds(file, entries, what, nodes) {
    if (!nodes) return;

    const topics = [...nodes.values()].filter((node) => node.level === "topic").map((node) => node.id);

    for (const entry of entries) {
        if (topicPractice && !topics.includes(entry.topicId)) {
            errors.push(`${file} ${entry.id}: topicId must name a topic of this module`);
        } else if (!topicPractice && entry.topicId !== undefined) {
            errors.push(`${file} ${entry.id}: topicId is only for a tutorial with topicPractice`);
        }
    }

    if (!topicPractice) return;

    for (const id of topics) {
        if (!entries.some((entry) => entry.topicId === id)) errors.push(`${file}: topic ${id} has no ${what}`);
    }
}

/**
 * A topic's questions name a section or subsection of that topic first, since the page shows their buttons there; and
 * each subsection needs quiz questions of its own.
 */
function checkPlaces(file, entries, nodes, perSubsection) {
    if (!nodes || !topicPractice) return;

    for (const { topicId, question } of entries) {
        const [first] = question.relatedIds ?? [];

        if (typeof first !== "string" || !first.startsWith(`${topicId}.`)) {
            errors.push(`${file} ${question.id}: relatedIds must start with a section or subsection of topic ${topicId}`);
        }
    }

    if (!perSubsection) return;

    for (const node of nodes.values()) {
        if (node.level !== "subsection") continue;

        const count = entries.filter(({ question }) => question.relatedIds?.[0] === node.id).length;

        if (count < perSubsection) warnings.push(`${file}: subsection ${node.id} has ${count} of ${perSubsection} questions`);
    }
}

function nonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function checkSources(where, sources) {
    if (!Array.isArray(sources) || sources.length === 0) {
        errors.push(`${where}: sources must be a non-empty array`);

        return;
    }

    sources.forEach((s, i) => {
        if (!s || !s.name || !s.url || !s.license) errors.push(`${where}: sources[${i}] needs name, url and license`);
    });
}

/** An ID must be new across every quiz and interview file, and must start with the given prefix. */
function checkAssessmentId(where, id, prefix) {
    if (!nonEmptyString(id)) {
        errors.push(`${where}: missing id`);

        return false;
    }

    if (assessmentIds.has(id)) errors.push(`${where}: duplicate id ${id}`);
    assessmentIds.add(id);

    if (!new RegExp(`^${prefix.replace(/[.]/g, "\\.")}\\d+$`).test(id)) {
        errors.push(`${where}: id ${id} should look like ${prefix}N`);
    }

    return true;
}

/** relatedIds must name lessons, topics, sections or subsections of this module. */
function checkRelatedIds(where, relatedIds, nodes) {
    if (!Array.isArray(relatedIds)) {
        errors.push(`${where}: relatedIds must be an array`);

        return;
    }

    for (const id of relatedIds) {
        const node = nodes && nodes.get(id);

        if (!nodes) {
            warnings.push(`${where}: relatedIds ${id} can't be checked until the module has a content file`);
        } else if (!node || node.level === "module") {
            errors.push(
                `${where}: relatedIds ${JSON.stringify(id)} is not a lesson, topic, section or subsection of this module`,
            );
        }
    }
}

function checkQuestion(where, q, nodes) {
    if (!QUESTION_KINDS.includes(q.kind)) errors.push(`${where}: kind must be one of ${QUESTION_KINDS.join(", ")}`);
    if (!nonEmptyString(q.prompt)) errors.push(`${where}: prompt is empty`);
    if (!nonEmptyString(q.explanation)) errors.push(`${where}: explanation is empty`);
    if (q.code !== undefined && !nonEmptyString(q.code)) errors.push(`${where}: code, when present, must be a non-empty string`);
    if (q.language !== undefined && !nonEmptyString(q.language))
        errors.push(`${where}: language, when present, must be a non-empty string`);
    if ((q.kind === "output" || q.kind === "bug") && !nonEmptyString(q.code)) errors.push(`${where}: this kind needs code`);

    const options = Array.isArray(q.options) ? q.options : [];

    if (!Array.isArray(q.options) || options.length < 2) errors.push(`${where}: options must have at least 2 entries`);
    if (options.some((o) => !nonEmptyString(o))) errors.push(`${where}: every option must be a non-empty string`);
    if (new Set(options).size !== options.length) errors.push(`${where}: options must be unique`);

    if (q.kind === "trueFalse" && JSON.stringify(options) !== JSON.stringify(["True", "False"])) {
        errors.push(`${where}: a trueFalse question's options must be ["True", "False"]`);
    }

    const correct = q.correct;

    if (!Array.isArray(correct) || correct.length === 0) {
        errors.push(`${where}: correct must list at least one option index`);
    } else {
        if (correct.some((i) => !Number.isInteger(i) || i < 0 || i >= options.length)) {
            errors.push(`${where}: every correct index must point into options`);
        }

        if (new Set(correct).size !== correct.length) errors.push(`${where}: correct has duplicate indices`);

        if (q.kind !== "multiple" && correct.length !== 1) {
            errors.push(`${where}: a ${q.kind} question needs exactly one correct index`);
        }

        if (q.kind === "multiple" && correct.length === options.length) {
            warnings.push(`${where}: every option is correct; consider a wrong one`);
        }
    }

    checkRelatedIds(where, q.relatedIds, nodes);
}

function checkQuizFile(file, data, mod, nodes) {
    if (data.moduleId !== mod.id) errors.push(`${file}: moduleId is ${JSON.stringify(data.moduleId)}, expected "${mod.id}"`);

    if (!Array.isArray(data.quizzes) || data.quizzes.length === 0) {
        errors.push(`${file}: quizzes must be a non-empty array`);

        return;
    }

    checkTopicIds(file, data.quizzes, "quiz", nodes);

    if (!topicPractice && (data.quizzes.length < 4 || data.quizzes.length > 6)) {
        warnings.push(`${file}: has ${data.quizzes.length} quizzes; the guide asks for 4 to 6`);
    }

    data.quizzes.forEach((quiz, qi) => {
        const where = `${file} quizzes[${qi}]`;

        checkAssessmentId(where, quiz.id, `${mod.id}-quiz-`);

        if (!nonEmptyString(quiz.title)) errors.push(`${where}: title is empty`);
        if (!nonEmptyString(quiz.description)) errors.push(`${where}: description is empty`);

        if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) {
            errors.push(`${where}: questions must be a non-empty array`);

            return;
        }

        const [min, max] = topicPractice ? [6, 30] : [8, 12];

        if (quiz.questions.length < min || quiz.questions.length > max) {
            warnings.push(`${where} ${quiz.id}: has ${quiz.questions.length} questions; the guide asks for ${min} to ${max}`);
        }

        quiz.questions.forEach((q, i) => {
            const qWhere = `${file} ${quiz.id || where} questions[${i}]`;

            checkAssessmentId(qWhere, q.id, `${quiz.id}-q`);
            checkQuestion(`${file} ${q.id || qWhere}`, q, nodes);
        });
    });

    checkPlaces(
        file,
        data.quizzes.flatMap((quiz) => (quiz.questions ?? []).map((question) => ({ topicId: quiz.topicId, question }))),
        nodes,
        2,
    );
    checkSources(file, data.sources);
}

function checkInterviewFile(file, data, mod, nodes) {
    if (data.moduleId !== mod.id) errors.push(`${file}: moduleId is ${JSON.stringify(data.moduleId)}, expected "${mod.id}"`);

    if (!Array.isArray(data.questions) || data.questions.length === 0) {
        errors.push(`${file}: questions must be a non-empty array`);

        return;
    }

    checkTopicIds(file, data.questions, "interview question", nodes);

    const perPage = new Map();

    for (const q of data.questions) perPage.set(q.topicId, (perPage.get(q.topicId) ?? 0) + 1);

    const most = topicPractice ? 6 : 10;

    for (const [topicId, count] of perPage) {
        if (count > most) {
            errors.push(`${file}: has ${count} questions${topicId ? ` for topic ${topicId}` : ""}; at most ${most} are allowed`);
        }
    }

    data.questions.forEach((q, i) => {
        const where = `${file} ${q.id || `questions[${i}]`}`;

        checkAssessmentId(where, q.id, `${mod.id}-iq-`);

        if (!nonEmptyString(q.question)) errors.push(`${where}: question is empty`);
        if (!nonEmptyString(q.answer)) errors.push(`${where}: answer is empty`);

        if (!Array.isArray(q.keyPoints) || q.keyPoints.length === 0 || q.keyPoints.some((k) => !nonEmptyString(k))) {
            errors.push(`${where}: keyPoints must be a non-empty array of strings`);
        }

        if (!Array.isArray(q.followUps)) {
            errors.push(`${where}: followUps must be an array (it may be empty)`);
        } else {
            q.followUps.forEach((f, fi) => {
                if (!f || !nonEmptyString(f.question) || !nonEmptyString(f.answer)) {
                    errors.push(`${where}: followUps[${fi}] needs a question and an answer`);
                }
            });
        }

        if (q.code !== undefined && (!q.code || typeof q.code.title !== "string" || !nonEmptyString(q.code.code))) {
            errors.push(`${where}: code, when present, needs a title, language and code`);
        }

        checkRelatedIds(where, q.relatedIds, nodes);
    });

    checkPlaces(
        file,
        data.questions.map((question) => ({ topicId: question.topicId, question })),
        nodes,
        0,
    );
    checkSources(file, data.sources);
}

/** Reads and checks a module's quizFile and interviewFile, if it has them. */
function checkAssessments(mod, nodes, referenced) {
    const kinds = [
        { key: "quizFile", dir: "quizzes", check: checkQuizFile },
        { key: "interviewFile", dir: "interview", check: checkInterviewFile },
    ];

    for (const { key, dir, check } of kinds) {
        const file = mod[key];

        if (file === null || file === undefined) {
            missingAssessments[key].push(mod.id);
            continue;
        }

        if (typeof file !== "string" || !file.startsWith(`${dir}/`)) {
            errors.push(`curriculum.json: module ${mod.id} ${key} should be a path under ${dir}/`);
            continue;
        }

        referenced.add(path.normalize(file));

        const data = readJson(path.join(contentDir, file));

        if (data) check(file, data, mod, nodes);
    }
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
    const curriculum = readJson(path.join(contentDir, "curriculum.json"));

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
            checkAssessments(mod, null, referencedFiles);
            continue;
        }

        referencedFiles.add(path.normalize(mod.contentFile));

        const file = mod.contentFile;
        const root = readJson(path.join(contentDir, file));

        if (!root) {
            checkAssessments(mod, null, referencedFiles);
            continue;
        }

        if (root.id !== mod.id) errors.push(`${file}: root id is ${root.id}, but curriculum.json points module ${mod.id} at it`);
        if (root.title !== mod.title) warnings.push(`${file}: title "${root.title}" differs from curriculum.json "${mod.title}"`);

        const nodes = walkModuleFile(file, root);

        for (const node of nodes.values()) {
            if (node.level === "lesson" && !nonEmptyString(node.goal)) errors.push(`${file}: lesson ${node.id} has no goal`);
        }

        topicPractice = tutorialPractice || mod.topicPractice === true;
        checkAssessments(mod, nodes, referencedFiles);

        const subsections = [...nodes.values()].filter((node) => node.level === "subsection");
        const written = subsections.filter((node) => nonEmptyString(node.explanation)).length;

        if (mod.outlineOnly) {
            warnings.push(`module ${mod.id} "${mod.title}" has titles only so far`);
            if (written > 0)
                errors.push(`curriculum.json: module ${mod.id} is outlineOnly but ${written} subsections are written`);
        } else if (written === 0) {
            errors.push(`curriculum.json: module ${mod.id} has titles only; mark it outlineOnly`);
        }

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

    for (const dirName of ["lessons", "quizzes", "interview"]) {
        const dir = path.join(contentDir, dirName);

        if (!fs.existsSync(dir)) continue;

        for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
            if (!referencedFiles.has(path.normalize(`${dirName}/${name}`))) {
                warnings.push(`${dirName}/${name} is not referenced by any module in curriculum.json`);
            }
        }
    }
}

for (const { id, topicPractice: perTopic } of tutorials) {
    tutorialPractice = perTopic === true;
    topicPractice = tutorialPractice;
    contentDir = path.join(contentRoot, id);
    assessmentIds.clear();
    missingAssessments = { quizFile: [], interviewFile: [] };

    const [firstError, firstWarning] = [errors.length, warnings.length];

    main();

    for (const [key, ids] of Object.entries(missingAssessments)) {
        if (ids.length > 0) warnings.push(`${ids.length} module(s) have no ${key} yet: ${ids.join(", ")}`);
    }

    for (let i = firstError; i < errors.length; i++) errors[i] = `${id}: ${errors[i]}`;
    for (let i = firstWarning; i < warnings.length; i++) warnings[i] = `${id}: ${warnings[i]}`;
}

for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✖ ${e}`);

if (errors.length > 0) {
    console.error(`\n✖ Content validation failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
    process.exit(1);
}
console.log(`✔ Content is valid (${warnings.length} warning(s)).`);
