/**
 * Builds the prompt that "Discuss with Claude" puts into a new claude.ai chat.
 *
 * The prompt holds only lesson content (titles, code, output, question) and a link back to the app. Nothing about the
 * reader, such as their progress, answers or settings, goes into it.
 */

import type { CodeExample, QuizQuestion } from "../../types/lesson";

export type DiscussMode = "explain" | "tradeoffs" | "quiz";

export const DISCUSS_MODES: { mode: DiscussMode; label: string; hint: string }[] = [
    { mode: "explain", label: "Explain", hint: "A senior-level walk-through" },
    { mode: "tradeoffs", label: "Discuss trade-offs", hint: "Alternatives, costs and when to choose each" },
    { mode: "quiz", label: "Quiz me on this", hint: "Interview-style questions, one at a time" },
];

/**
 * claude.ai opens a new chat with its message box filled from the q parameter; the reader still presses Send.
 * See https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link (claude://claude.ai/new?q=...).
 */
export const CLAUDE_NEW_CHAT_URL = "https://claude.ai/new";

/** Longest link we build. claude.ai cuts q at about 14,000 characters; a much shorter link is safe in every browser. */
export const MAX_URL_LENGTH = 8000;

const AUDIENCE =
    "I'm a senior software engineer preparing for technical interviews, working in C# 14 and .NET 10. " +
    "I'm studying this from my C# tutorial.";

const EXAMPLE_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        "Explain this example in depth: what each part does and why, how the compiler and the .NET runtime handle it, " +
        "and how it produces the output shown. Point out the idioms and details an interviewer would expect a senior " +
        "engineer to know, and anything that changed in recent C# versions.",
    tradeoffs:
        "Discuss the design trade-offs in this example: the alternatives modern C# 14 and .NET 10 offer, their " +
        "performance and allocation costs, readability, thread safety and failure modes. Say when you'd choose each " +
        "approach in production code, and how I should defend that choice in an interview.",
    quiz:
        "Quiz me on this example like a senior-level technical interviewer. Ask one question at a time, from the " +
        "fundamentals up to tricky edge cases, and wait for my answer. After each answer, give feedback and the ideal " +
        "answer before asking the next question.",
};

const QUESTION_INSTRUCTIONS: Record<DiscussMode, string> = {
    explain:
        "Explain this question: why the correct answer is right, why each other option is wrong, and the underlying " +
        "C# and .NET behaviour a senior engineer should be able to explain in an interview.",
    tradeoffs:
        "Use this question as a starting point to discuss the trade-offs around the concept it tests: the alternatives " +
        "in C# 14 and .NET 10, their costs and failure modes, and how I'd discuss them in a senior-level interview.",
    quiz:
        "Quiz me on the concept behind this question like a senior-level technical interviewer. Don't reveal the answer " +
        "yet: let me answer it first, then ask harder follow-up questions one at a time, giving feedback and the ideal " +
        "answer after each.",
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

function examplePrompt(mode: DiscussMode, example: CodeExample, label: string, context: PromptContext, code: string): string {
    const parts = [
        AUDIENCE,
        EXAMPLE_INSTRUCTIONS[mode],
        where(context, example.title ? `${label}: ${example.title}` : label),
        `Code:\n${fence(code, example.language)}`,
    ];

    if (example.expectedOutput) {
        parts.push(`Expected output (line N matches the "// Output N:" comments):\n${fence(example.expectedOutput)}`);
    }

    parts.push(`Return to example: ${context.returnUrl}`);
    return parts.join("\n\n");
}

export interface BuiltPrompt {
    /** The whole prompt, for the clipboard. */
    full: string;
    /** The claude.ai link; its prompt has shortened code when the whole prompt didn't fit. */
    url: string;
    shortened: boolean;
}

function chatUrl(prompt: string): string {
    return `${CLAUDE_NEW_CHAT_URL}?q=${encodeURIComponent(prompt)}`;
}

/** A prompt about one code example. When the link would be too long, code lines are cut from the end until it fits. */
export function buildExamplePrompt(mode: DiscussMode, example: CodeExample, label: string, context: PromptContext): BuiltPrompt {
    const full = examplePrompt(mode, example, label, context, example.code);
    let url = chatUrl(full);

    if (url.length <= MAX_URL_LENGTH) {
        return { full, url, shortened: false };
    }

    const lines = example.code.split("\n");
    let keep = lines.length;

    do {
        keep = Math.floor(keep * 0.8);
        url = chatUrl(examplePrompt(mode, example, label, context, [...lines.slice(0, keep), CODE_SHORTENED].join("\n")));
    } while (url.length > MAX_URL_LENGTH && keep > 0);

    if (url.length > MAX_URL_LENGTH) {
        // Even without code it doesn't fit (a very long output); the link then just asks to paste the full prompt.
        url = chatUrl(`${AUDIENCE}\n\n${EXAMPLE_INSTRUCTIONS[mode]}\n\n(Paste the full example from the clipboard here.)`);
    }

    return { full, url, shortened: true };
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
