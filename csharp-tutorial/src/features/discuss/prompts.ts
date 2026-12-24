/**
 * Builds the prompt that "Discuss with Claude" puts into a new claude.ai chat.
 *
 * A prompt about a code example is a short question and the code. A prompt about a quiz or interview question also holds
 * its place in the tutorial and a link back to the app. Nothing about the reader, such as their progress, answers or
 * settings, goes into it.
 */

import { tutorial } from "../../app/tutorials";
import type { AssessmentQuestion, InterviewQuestion, QuestionKind } from "../../types/assessment";
import type { CodeExample, Exercise, QuizQuestion, TypeDeclaration } from "../../types/lesson";

export type DiscussMode = "explain" | "tradeoffs" | "quiz";

/** A code box's or subsection's menu has one more item: its code or name on its own, for the reader's own question. */
export type CodeDiscussMode = DiscussMode | "ask";

export interface DiscussModeOption<M extends CodeDiscussMode = DiscussMode> {
    mode: M;
    label: string;
    hint: string;
}

export const DISCUSS_MODES: DiscussModeOption[] = [
    { mode: "explain", label: "Explain", hint: "A senior-level walk-through" },
    { mode: "tradeoffs", label: "Discuss trade-offs", hint: "Alternatives, costs and when to choose each" },
    { mode: "quiz", label: "Quiz me on this", hint: "Interview-style questions, one at a time" },
];

/** The menu on an example or exercise. */
export const CODE_MODES: DiscussModeOption<CodeDiscussMode>[] = [
    { mode: "ask", label: "Ask a Question", hint: "Just the code; type your own question" },
    ...DISCUSS_MODES,
];

/** The menu in a subsection's heading. */
export const SUBSECTION_MODES: DiscussModeOption<CodeDiscussMode>[] = [
    { mode: "ask", label: "Ask a Question", hint: "Just where you are; type your own question" },
    ...DISCUSS_MODES,
];

/** The menu on a quiz question that hasn't been scored yet: no prompt gives the answer away. */
export const UNSCORED_QUESTION_MODES: DiscussModeOption[] = [
    { mode: "explain", label: "Explain", hint: "The concept it tests, without giving the answer away" },
    { mode: "tradeoffs", label: "Discuss trade-offs", hint: "Alternatives and costs, without giving the answer away" },
    { mode: "quiz", label: "Quiz me on this", hint: "Interview-style questions, one at a time" },
];

/** The menu on an interview question. Only "Interview me" keeps the model answer out of the prompt. */
export const INTERVIEW_MODES: DiscussModeOption[] = [
    { mode: "explain", label: "Explain this answer", hint: "Why the model answer holds up, in depth" },
    {
        mode: "tradeoffs",
        label: "Discuss trade-offs and follow-ups",
        hint: "Alternatives, costs and what an interviewer asks next",
    },
    { mode: "quiz", label: "Interview me on this", hint: "Claude asks, you answer; the model answer stays hidden" },
];

/**
 * claude.ai opens a new chat with its message box filled from the q parameter; the reader still presses Send.
 * See https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link (claude://claude.ai/new?q=...).
 */
export const CLAUDE_NEW_CHAT_URL = "https://claude.ai/new";

/** Longest link we build. claude.ai cuts q at about 14,000 characters; a much shorter link is safe in every browser. */
export const MAX_URL_LENGTH = 8000;

const { audience: AUDIENCE, subject, stack, costs } = tutorial.prompts;

/** Short on purpose: the chat's message box shows this and the code, and nothing else. */
const EXAMPLE_QUESTIONS: Record<DiscussMode, string> = {
    explain: "Explain this example:",
    tradeoffs: "What are the trade-offs in this example, and what are the alternatives?",
    quiz: "Quiz me on this example, one question at a time:",
};

const QUESTION_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        "Explain this question: why the correct answer is right, why each other option is wrong, and the underlying " +
        `${subject} behaviour a senior engineer should be able to explain in an interview.`,
    tradeoffs:
        "Use this question as a starting point to discuss the trade-offs around the concept it tests: the alternatives " +
        `in ${stack}, their costs and failure modes, and how I'd discuss them in a senior-level interview.`,
    quiz:
        "Quiz me on the concept behind this question like a senior-level technical interviewer. Don't reveal the answer " +
        "yet: let me answer it first, then ask harder follow-up questions one at a time, giving feedback and the ideal " +
        "answer after each.",
};

/** For a quiz question before the quiz is scored: the reader hasn't answered yet, so nothing may give the answer away. */
const UNSCORED_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        "I'm taking a quiz with this question and haven't answered it yet, so don't tell me which option is right or " +
        `rule any option out. Explain the ${subject} concept it tests, in depth, so I can work out the answer myself.`,
    tradeoffs:
        "I'm taking a quiz with this question and haven't answered it yet, so don't tell me which option is right or " +
        `rule any option out. Discuss the trade-offs around the concept it tests: the alternatives in ${stack}, ` +
        "their costs and failure modes, and how I'd discuss them in a senior-level interview.",
    quiz: QUESTION_INSTRUCTIONS.quiz,
};

/** For a quiz question after the quiz is scored, which may have more than one right option. */
const SCORED_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        "Explain this question: why the correct answer is right, why each other option is wrong, and the underlying " +
        `${subject} behaviour a senior engineer should be able to explain in an interview.`,
    tradeoffs: QUESTION_INSTRUCTIONS.tradeoffs,
    quiz: QUESTION_INSTRUCTIONS.quiz,
};

const INTERVIEW_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        `Explain this interview question and its model answer in depth: why the answer is right, the ${subject} ` +
        "behaviour behind each point, what a strong senior candidate adds beyond it, and the common wrong or shallow " +
        "answers interviewers hear.",
    tradeoffs:
        `Discuss the trade-offs behind this interview question: the alternatives in ${stack}, their ` +
        `${costs}, ` +
        "and when you'd choose each in production. Then walk me through " +
        "the follow-up questions an interviewer is likely to ask and how a senior engineer should answer them.",
    quiz:
        "Interview me on this question like a senior-level technical interviewer. Ask it, then wait for my answer; don't " +
        "give the answer first. After I answer, tell me what was strong, what was missing or wrong, and what an ideal " +
        "answer covers, then ask probing follow-up questions one at a time, giving feedback after each.",
};

const KIND_NAMES: Record<QuestionKind, string> = {
    single: "pick one",
    multiple: "pick every answer that applies",
    trueFalse: "true or false",
    output: "pick the exact output",
    bug: "spot the bug",
};

export interface PromptContext {
    /** Level path, e.g. "M13 L5 T2 S1 Ss1". */
    path: string;
    /** Titles from the module down, e.g. ["Module 13: Generics", "Lesson 13.5: Constraints", …]. */
    trail: string[];
    /** Address that brings the reader back to this item in the app. */
    returnUrl: string;
}

const CODE_SHORTENED = "// … the rest of the code was cut to fit the link";

function fence(text: string, language = ""): string {
    // A longer fence than any backtick run inside keeps the code block whole.
    const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
    const ticks = "`".repeat(longest + 1);
    return `${ticks}${language}\n${text}\n${ticks}`;
}

function where(context: PromptContext, item: string): string {
    return [`Where it is: ${context.path}, ${item}`, ...context.trail.map((t) => `- ${t}`)].join("\n");
}

/** For an exercise the reader may not have tried yet, so no prompt asks for the solution. */
const EXERCISE_QUESTIONS: Record<DiscussMode, string> = {
    explain: "Help me understand this exercise and how to approach it, without giving me the solution:",
    tradeoffs: "What approaches could solve this exercise, and what are their trade-offs? Don't write the full solution.",
    quiz: "Quiz me on the concepts this exercise practises, one question at a time:",
};

export interface BuiltPrompt {
    /** The whole prompt, for the clipboard. */
    full: string;
    /** The claude.ai link; its prompt has shortened code when the whole prompt didn't fit. */
    url: string;
    shortened: boolean;
    /** The prompt is the code or subsection's name alone, with no question of ours. */
    bare?: boolean;
}

function chatUrl(prompt: string): string {
    return `${CLAUDE_NEW_CHAT_URL}?q=${encodeURIComponent(prompt)}`;
}

/**
 * A short question, then what it is about and its code. The code goes in as it is, without a Markdown fence, which the
 * message box would show as backticks. When the link would be too long, code lines are cut from the end until it fits.
 */
function codePrompt(question: string, code: string, description?: string): BuiltPrompt {
    const prompt = (body: string) => [question, description, body].filter(Boolean).join("\n\n");
    const full = prompt(code);
    let url = chatUrl(full);

    if (url.length <= MAX_URL_LENGTH) {
        return { full, url, shortened: false };
    }

    const lines = code.split("\n");
    let keep = lines.length;

    do {
        keep = Math.floor(keep * 0.8);
        url = chatUrl(prompt([...lines.slice(0, keep), CODE_SHORTENED].join("\n")));
    } while (url.length > MAX_URL_LENGTH && keep > 0);

    return { full, url, shortened: true };
}

/**
 * The code and nothing else, so the reader can type their own question under it: the link ends with an empty line for
 * that, the clipboard holds the code as it is.
 */
function askPrompt(code: string): BuiltPrompt {
    const { url, shortened } = codePrompt("", `${code.trimEnd()}\n\n`);
    return { full: code, url, shortened, bare: true };
}

export function buildExamplePrompt(mode: CodeDiscussMode, example: CodeExample): BuiltPrompt {
    if (mode === "ask") {
        return askPrompt(example.code);
    }

    return codePrompt(EXAMPLE_QUESTIONS[mode], example.code);
}

export function buildExercisePrompt(mode: CodeDiscussMode, exercise: Exercise): BuiltPrompt {
    if (mode === "ask") {
        // An exercise with no starter code has only its description to ask about.
        return askPrompt(exercise.starterCode || exercise.prompt);
    }

    return codePrompt(EXERCISE_QUESTIONS[mode], exercise.starterCode, exercise.prompt);
}

const SUBSECTION_QUESTIONS: Record<DiscussMode, string> = {
    explain: "Explain this in more depth:",
    tradeoffs: "What are the trade-offs in this, and what are the alternatives?",
    quiz: "Quiz me on this, one question at a time:",
};

/**
 * Names the subsection rather than sending its text, e.g. "C# Tutorial: M8 … > L1 … > T1 … > S2 … > Ss1 …", so the
 * message box stays short. `crumbs` holds each level's badge and title, from the module down.
 */
export function buildSubsectionPrompt(mode: CodeDiscussMode, crumbs: string[]): BuiltPrompt {
    const line = `${tutorial.title}: ${crumbs.join(" > ")}`;
    return mode === "ask" ? askPrompt(line) : codePrompt(SUBSECTION_QUESTIONS[mode], line);
}

/** Like a subsection's prompt, with the declared type named at the end, such as "type System.ValueTuple<T1, T2>". */
export function buildDeclarationPrompt(mode: CodeDiscussMode, crumbs: string[], declaration: TypeDeclaration): BuiltPrompt {
    const { namespace, type, language } = declaration;
    let name = namespace ? `type ${namespace}.${type}` : `compiler-generated code for ${type}`;

    // Outside C# the namespace is where the type comes from, such as a package, and nothing is compiler-generated.
    if (language !== "csharp") {
        name = namespace ? `type definition of ${type} in ${namespace}` : `type definition of ${type}`;
    }

    return buildSubsectionPrompt(mode, [...crumbs, name]);
}

function letter(index: number): string {
    return String.fromCharCode(65 + index);
}

/**
 * The link for a prompt, and whether it had to be cut. Each shorter version is tried in turn; when none fits, the link
 * asks the reader to paste the full prompt from the clipboard.
 */
function fit(full: string, shorter: string[], fallback: string): BuiltPrompt {
    let url = chatUrl(full);

    if (url.length <= MAX_URL_LENGTH) {
        return { full, url, shortened: false };
    }

    url = shorter.map(chatUrl).find((u) => u.length <= MAX_URL_LENGTH) ?? chatUrl(fallback);
    return { full, url, shortened: true };
}

function pasteFallback(instructions: string, what: string): string {
    return `${AUDIENCE}\n\n${instructions}\n\n(Paste the full ${what} from the clipboard here.)`;
}

/**
 * A prompt about one question of a module quiz. Until the quiz is scored no prompt holds the answer, and "Quiz me"
 * never does. The reader's own answers are never sent.
 */
export function buildAssessmentQuestionPrompt(
    mode: DiscussMode,
    question: AssessmentQuestion,
    label: string,
    context: PromptContext,
    scored: boolean,
): BuiltPrompt {
    const instructions = (scored ? SCORED_INSTRUCTIONS : UNSCORED_INSTRUCTIONS)[mode];

    const options = question.options.map((option, i) =>
        option.includes("\n") ? `${letter(i)}.\n${fence(option)}` : `${letter(i)}. ${option}`,
    );

    function prompt(code: string | undefined): string {
        const parts = [
            AUDIENCE,
            instructions,
            where(context, label),
            `Question (${KIND_NAMES[question.kind]}): ${question.prompt}`,
        ];

        if (code !== undefined) {
            parts.push(`Code:\n${fence(code, question.language ?? tutorial.codeLanguage)}`);
        }

        parts.push(`Options:\n${options.join("\n")}`);

        if (scored && mode !== "quiz") {
            const right = question.correct.map(letter).join(", ");
            parts.push(`Correct answer${question.correct.length > 1 ? "s" : ""}: ${right}. ${question.explanation}`);
        }

        parts.push(`Return to question: ${context.returnUrl}`);
        return parts.join("\n\n");
    }

    const shorter = question.code ? [prompt(cutCode(question.code, 0.5)), prompt(cutCode(question.code, 0.2))] : [];
    return fit(prompt(question.code), shorter, pasteFallback(instructions, "question"));
}

function cutCode(code: string, share: number): string {
    const lines = code.split("\n");
    return [...lines.slice(0, Math.floor(lines.length * share)), CODE_SHORTENED].join("\n");
}

/** A prompt about one interview question. "Interview me" leaves out the model answer and everything that gives it away. */
export function buildInterviewPrompt(
    mode: DiscussMode,
    question: InterviewQuestion,
    label: string,
    context: PromptContext,
): BuiltPrompt {
    const instructions = INTERVIEW_INSTRUCTIONS[mode];

    function prompt(withCode: boolean, withFollowUpAnswers: boolean): string {
        const parts = [AUDIENCE, instructions, where(context, label), `Interview question: ${question.question}`];

        if (mode !== "quiz") {
            parts.push(`Model answer:\n${question.answer}`);

            if (question.keyPoints.length > 0) {
                parts.push(`What the interviewer listens for:\n${question.keyPoints.map((p) => `- ${p}`).join("\n")}`);
            }

            if (withCode && question.code) {
                const title = question.code.title ? ` (${question.code.title})` : "";
                parts.push(`Code${title}:\n${fence(question.code.code, question.code.language)}`);
            }

            if (question.followUps.length > 0) {
                const followUps = question.followUps.map((f) =>
                    withFollowUpAnswers ? `- ${f.question}\n  Answer: ${f.answer}` : `- ${f.question}`,
                );

                parts.push(`Likely follow-ups:\n${followUps.join("\n")}`);
            }
        }

        parts.push(`Return to question: ${context.returnUrl}`);
        return parts.join("\n\n");
    }

    return fit(prompt(true, true), [prompt(false, true), prompt(false, false)], pasteFallback(instructions, "question"));
}

/** A prompt about one quiz or interview question. "Quiz me" leaves the answer out, so it isn't spoiled. */
export function buildQuestionPrompt(
    mode: DiscussMode,
    question: QuizQuestion,
    label: string,
    context: PromptContext,
): BuiltPrompt {
    const letters = question.options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`);

    const parts = [
        AUDIENCE,
        QUESTION_INSTRUCTIONS[mode],
        where(context, `quiz ${label.toLowerCase()}`),
        `Question: ${question.question}\n${letters.join("\n")}`,
    ];

    if (mode !== "quiz") {
        const answer = `Correct answer: ${String.fromCharCode(65 + question.answerIndex)}`;
        parts.push(question.explanation ? `${answer}. ${question.explanation}` : answer);
    }

    parts.push(`Return to question: ${context.returnUrl}`);
    const full = parts.join("\n\n");
    const url = chatUrl(full);

    return url.length <= MAX_URL_LENGTH
        ? { full, url, shortened: false }
        : {
              full,
              url: chatUrl(`${AUDIENCE}\n\n${QUESTION_INSTRUCTIONS[mode]}\n\n(Paste the full question from the clipboard here.)`),
              shortened: true,
          };
}
