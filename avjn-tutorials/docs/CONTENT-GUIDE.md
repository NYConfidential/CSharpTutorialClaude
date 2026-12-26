# Content guide: quizzes and interview questions

The app holds several tutorials. `src/app/tutorials.json` lists them for the front page, and each keeps its content in `public/content/<id>/`, with the same files and the same rules. To add a tutorial, add an entry there and a folder with its `curriculum.json`. Until a module's lessons are written, give it a content file with titles and empty subsections and `"outlineOnly": true` in `curriculum.json`; the menu then shows all its levels with a "soon" tag. Remove that line when the lessons are written.

The rest of this guide describes the C# tutorial. The Claude tutorial follows it too, with these differences: facts come from Anthropic's documentation, quiz code and starter code are plain text unless they name a language, and output that Claude would write is marked as an example, since it varies. Every Claude module gives each topic its own quiz and interview questions (see below); its IDs start at 101, so scores saved for the old module quizzes don't attach to new ones.

Every topic of every module, in all three tutorials, has its own quiz and interview questions (see "Per-topic quizzes and interview questions").

The working rules are in the repository's `docs/rules.json` (every project) and in `tutorial-rules.json` here (tutorials only). Options > Application > Instructions shows both.

## Basic subsections

A subsection that a senior engineer likely knows carries `"basic": true` beside its `level`. The page shows a "Skip if you know this" button on every subsection, tagged or not; the topic's quiz is the reader's check.

## Pages and lesson goals

A lesson has an overview page, showing its `goal` (one plain sentence in the lesson's node of the module file, required) and its topics, and every topic has a page of its own with its sections and subsections.

## Per-topic quizzes and interview questions

Each topic has its own quiz and interview questions: the React tutorial is marked `"topicPractice": true` in `tutorials.json`, and every module of the C# and Claude tutorials is marked in its `curriculum.json`. Buttons under the topic's title and cards at its end open them in a panel, and buttons at the end of each subsection open it at that part. The files, their wiring in `curriculum.json` and their fields are the ones described below, one `quizzes/module-NN.json` and one `interview/module-NN.json` per module, with these rules:

- Every quiz and every interview question has a `topicId` such as `"2.1.3"`.
- Every topic of the module needs at least one quiz and one interview question, so add a module's file only when it covers all its topics.
- One quiz per topic, with 2 questions for each subsection and at least 6 in all.
- 5 interview questions per topic, at most 6, each with a short model answer (one or two short paragraphs).
- The quick questions in a subsection's `quiz` array are not shown in a module with per-topic practice. When you write a module's topic quizzes, move the good ones that aren't already covered into them (with new IDs and `"kind": "single"`) and leave the arrays empty.
- Mix the kinds: `single` (shown as "Multiple choice"), `output` ("Predict the output") and `bug` ("Spot the bug": the faulty code in `code`, the options say what is wrong), with an occasional `multiple`.
- The first entry of `relatedIds` is the subsection (or section) of the topic that the question tests. It is the label above the question, and it puts the "Quiz" and "Interview" buttons at the end of that subsection.
- IDs keep the module's pattern (`1-quiz-3`, `1-quiz-3-q2`, `1-iq-12`), numbered through the file in topic order. A module that moved from the old module-wide files starts its new numbers at 101 where the old ones must not be reused.
- Copy `public/content/react/quizzes/module-01.json` and `interview/module-01.json`.
- Check every `output` program by rendering it, and every `bug` by type-checking or running it.

## Audience and level

The reader is a **senior software engineer** preparing for interviews. Write for that level:

- Skip beginner trivia ("what is a variable", "which keyword declares a class"). The lessons already cover the basics.
- Favour depth and judgment: trade-offs, design decisions, performance and memory behaviour, failure modes, debugging scenarios, "what happens when…", and subtle predict-the-output programs.
- Include version nuances where they matter (C# 12 to 15, .NET 8 to 11), for example new types that replace old patterns.
- Distractors must be plausible: the mistakes a competent developer actually makes, not obvious jokes.
- Explanations say why the right answer is right **and** why the tempting wrong one is wrong, and add the practical takeaway ("so in code review…", "prefer… because…").
- Model interview answers sound like a strong senior candidate speaking: concise and precise, with reasoning, caveats, and how they'd verify or measure. Two or three short paragraphs, not an essay.

## Files and wiring

```
public/content/csharp/
  curriculum.json            each module has "quizFile" and "interviewFile"
  quizzes/module-NN.json     QuizFile
  interview/module-NN.json   InterviewFile
```

Add both paths to the module in `curriculum.json` (two-digit file names, like the lesson files):

```json
"contentFile": "lessons/module-07.json",
"quizFile": "quizzes/module-07.json",
"interviewFile": "interview/module-07.json",
```

A module without them shows the menu entries with a "soon" badge. The TypeScript types live in `src/types/assessment.ts`.

## Quiz file (`QuizFile`)

```json
{
    "moduleId": "13",
    "quizzes": [
        {
            "id": "13-quiz-1",
            "title": "Threads, the pool and the memory model",
            "description": "One sentence on what the quiz covers.",
            "questions": [
                {
                    "id": "13-quiz-1-q1",
                    "kind": "single",
                    "prompt": "…",
                    "options": ["…", "…", "…", "…"],
                    "correct": [1],
                    "explanation": "…",
                    "relatedIds": ["13.1.2.2"]
                }
            ]
        }
    ],
    "sources": [{ "name": "…", "url": "https://learn.microsoft.com/…", "license": "CC BY 4.0" }]
}
```

- One quiz per topic, with 2 questions for each subsection and at least 6 in all.
- Question kinds:
    - `single`: one right option (radios). 4 options is the norm.
    - `multiple`: one or more right options (checkboxes). The reader must pick exactly the right set. Use it for "which of these are true", with 4 or 5 options and at least one wrong one.
    - `trueFalse`: `options` must be exactly `["True", "False"]`. Use it sparingly, for statements a senior might get wrong.
    - `bug`: "spot the bug". The faulty code is in `code` and the options say what is wrong.
    - `output`: "what does this print?". `code` is required. Options are the exact output (use `\n` for line breaks); one option may be prose, such as "The order varies between runs" or "It throws …".
- `code` (optional for the other kinds) is plain C# shown in a code box. Order it so it reads from top to bottom: `using` lines (when they aren't implicit), then type declarations, then `class Program` with its helper methods and an explicit `Main` that runs the steps. A snippet with no declarations can be plain statements. Keep top-level statements only where the question is about them. The same order applies to code in any language: declarations first, then the steps that run. Name another language in `language`, such as `"sql"` or `"json"`.
- `correct` holds indices into `options`, counted from 0. Vary the position of the right answer.
- `relatedIds` lists one or two section or subsection IDs of the same topic, the one the question tests first. Wrong answers show them as "Review" links.
- Aim for a mix in each quiz: `output`, `bug` and `single` scenario questions, with an occasional `multiple` or `trueFalse`.

## Interview file (`InterviewFile`)

```json
{
    "moduleId": "13",
    "questions": [
        {
            "id": "13-iq-1",
            "question": "…",
            "answer": "First paragraph.\n\nSecond paragraph.",
            "keyPoints": ["…", "…"],
            "code": { "title": "…", "language": "csharp", "code": "…", "expectedOutput": "…", "runnable": true },
            "followUps": [{ "question": "…", "answer": "…" }],
            "relatedIds": ["13.3.1"]
        }
    ],
    "sources": []
}
```

- 5 questions per topic, at most 6 (the validator fails on more).
- Ask questions that real interviewers ask at senior level: open-ended ("walk me through…", "how would you design…", "compare X and Y, when do you use each?", "our service does Z, how do you diagnose it?").
- `answer`: the model answer. Separate paragraphs with a blank line (`\n\n`).
- `keyPoints`: 3 to 6 short phrases, the checklist an interviewer listens for.
- `followUps`: 0 to 2 probes an interviewer would use next, each with a short answer. Use `[]` when there are none.
- `code` (optional): a complete, runnable program that backs the answer, in the same shape as lesson code examples. Mark console output in the code with `// Output N: …` comments that match the `expectedOutput` lines, as lessons do.

## IDs

IDs are permanent: scores and self-ratings are saved by them in the reader's browser.

| What               | Pattern             | Example        |
| ------------------ | ------------------- | -------------- |
| Quiz               | `<module>-quiz-<n>` | `13-quiz-2`    |
| Quiz question      | `<quizId>-q<n>`     | `13-quiz-2-q4` |
| Interview question | `<module>-iq-<n>`   | `13-iq-7`      |

- Number from 1 in order. Never renumber or reuse an ID after it ships. To drop a question, delete it and leave the gap. To add one, give it the next unused number, even if it goes in the middle of the list.
- Don't use dots in these IDs; dotted IDs are reserved for the lesson tree.

## Lesson text and type definitions

- Write explanations in short paragraphs, with `- ` lists (`1. ` for steps) and **bold** key terms.
- Order code so it reads from top to bottom: declarations first, then the steps that run. In C# that is types, then `class Program` with its helpers and an explicit `Main`.
- Refer to another place by its badge path (`M9`, `M9.L3`), never `9.3` or "lesson 9.3". The app links it.
- A subsection lists the types it teaches or uses in `declarations`: `{ "type", "namespace"?, "language", "code"? }`. No namespace means compiler-generated code (outside C#, the namespace is the package or library file the type comes from). The page shows each topic's types once, in a "Type definitions" area at its top, and links type names in the text to them.
- A library type's definition is kept once in the tutorial's `types.json`, keyed by namespace and name, and its `declarations` entries leave `code` out. Show up to about 40 members in full; group a bigger type by purpose and keep every method name. `Type.Member` in the text links to the member's line when the definition has it. A method named on its own links too when the subsection makes its type clear.

## Facts, sources and code

- Facts come from Microsoft Learn and the .NET documentation, the C# language reference, or the dotnet/runtime repository (design docs and source). List every page you relied on in the file's `sources`, in the same form lessons use: `name`, `url`, `license` (`CC BY 4.0` for Microsoft Learn, `MIT` for dotnet/runtime).
- The C# book in the project files (C# 14 and .NET 10) is a coverage and structure reference only. Don't copy or paraphrase its text, examples or questions. Write everything in your own words.
- **Compile and run every program you show**, with the .NET 10 SDK (.NET 11 for material that needs C# 15 or .NET 11), and paste the real output. A file-based app is the quickest way: save the snippet as `check.cs` and run `dotnet run check.cs`. Only use `output` questions whose output is deterministic. If threads are involved, make it deterministic (Join, await, a single thread) or don't ask for the output.
- Comments in code: a comment that shows output (`// Output N: …`) goes at the end of the line that prints it. A comment that explains code goes on its own line **above** that code, at the same indent, never at the end of the line. Keep each comment to one short line that fits a phone. `npm run format:csharp` moves explanatory end-of-line comments above their line (scripts/move-comments.cs) before it runs CSharpier, and warns about any it cannot place; add `-- --report` to list what it moved and which output comments it recognised by their wording. The same rule holds in every language: in XML (`<!-- … -->`), shell (`# …`) and text boxes an explanatory comment goes above its line too, and `npm run validate:content` fails on one left at the end of a line. Options > Code > Output comments moves only output comments; it never moves an explanatory one.
- Check claims about behaviour by running them too (for example which exception is thrown, or what a task's status ends up as), not just the printed examples.

## Checks before you push

From `avjn-tutorials/`:

```
npm run validate:content
npm run lint
npm run prettier:check
npm run build
```

`validate:content` checks, among other things:

- the files exist, parse, and name the right `moduleId`
- IDs follow the patterns above and are unique across all quiz and interview files
- every question has a known `kind`, a prompt, at least two unique options, a valid non-empty `correct` (exactly one index except for `multiple`), and a non-empty explanation
- `trueFalse` options are `["True", "False"]`, and `output` questions have `code`
- interview questions have an answer, key points, a `followUps` array, at most 6 per topic, and well-formed code
- every topic of a module has a quiz and an interview question
- every reference to a place in the tutorial is written as its badge path
- every `relatedIds` entry exists in the module's lesson file
- `sources` is non-empty

It warns (without failing) when a quiz has fewer than 6 or more than 30 questions.

When several modules are written in parallel, each change touches only that module's own files and its own lines in `curriculum.json` (and, for a new library type, `types.json`), so the branches merge cleanly.

End the commit message with a `History-Title:` line (see the app's README.md).

## Last checked date

A module's `"checked"` date in `curriculum.json` is shown under each of its pages as "Code last checked". Set it only
after every C# example of the module has been compiled and run and its stated output compared.
