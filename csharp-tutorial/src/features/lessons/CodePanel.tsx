import { useAppSelector } from "../../app/hooks";
import type { CodeExample } from "../../types/lesson";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import type { BuiltPrompt, DiscussMode } from "../discuss/prompts";
import { CodeFullScreen } from "./CodeFullScreen";
import { FullScreenButton } from "./FullScreenButton";
import { useCommentsFit } from "./useCommentsFit";
import { useFullScreen } from "./useFullScreen";
import { useShownCode } from "./useShownCode";
import { type CSSProperties, useRef } from "react";

interface Props {
    example: CodeExample;
    /** The label above the box, such as "Example 1" or "Exercise starter". */
    label: string;
    /** Page element id, so a deep link can scroll to this box. */
    anchorId?: string;
    /** Builds the "Discuss with Claude" prompt; without it the box has no such button. */
    discuss?: (mode: DiscussMode) => BuiltPrompt;
    /** For a box whose full-screen button sits elsewhere, as an exercise's does in its heading. */
    noFullScreen?: boolean;
}

export function CodePanel({ example: given, label, anchorId, discuss, noFullScreen }: Props) {
    const { example, html, guide } = useShownCode(given);
    const fullScreenButton = useAppSelector((state) => state.fontSettings.current.codeFullScreen);
    const { open, opener, show: openFullScreen, dismiss } = useFullScreen();
    return (
        <figure className="code-panel" id={anchorId}>
            <figcaption>
                <span className="code-label">{label}</span>
                {example.title && <span className="code-title">{example.title}</span>}
                <span className="code-actions">
                    {fullScreenButton && !noFullScreen && (
                        <FullScreenButton label={label} opener={opener} onClick={openFullScreen} />
                    )}
                    {discuss && <DiscussWithClaude build={discuss} kind="example" subject={label} />}
                </span>
            </figcaption>
            <CodeBody example={example} html={html} guide={guide} />
            {open && (
                <CodeFullScreen label={label} title={example.title} discuss={discuss} opener={opener} onDismiss={dismiss}>
                    <CodeBody example={example} html={html} guide={guide} />
                </CodeFullScreen>
            )}
        </figure>
    );
}

/** The code and, when it has one, its numbered output: in the box on the page and in the full-screen view alike. */
export function CodeBody({
    example,
    html,
    guide,
}: {
    example: CodeExample;
    html: string | null;
    /** Where the box's width line stands, in characters from the start of a line; null for no line. */
    guide: number | null;
}) {
    const guideClass = guide === null ? "" : " code-guide";
    const guideStyle = guide === null ? undefined : ({ "--code-guide-chars": guide } as CSSProperties);

    const codeRef = useRef<HTMLPreElement>(null);
    useCommentsFit(codeRef, html);

    return (
        <>
            <pre ref={codeRef} className="code-island">
                {html === null ? (
                    <code className={`language-${example.language}${guideClass}`} style={guideStyle}>
                        {example.code}
                    </code>
                ) : (
                    // highlight.js escapes the code, so this HTML holds only its own <span> tags.
                    <code
                        className={`hljs language-${example.language}${guideClass}`}
                        style={guideStyle}
                        dangerouslySetInnerHTML={{ __html: html }}
                    />
                )}
            </pre>
            {example.expectedOutput && (
                <div className="code-output">
                    <span>Output</span>
                    {/* Numbered so each line matches the "// Output N:" comment in the code above. */}
                    <pre className="code-island output-lines">
                        <code>
                            {example.expectedOutput.split("\n").map((line, i) => (
                                // Output lines never reorder, so the index is a stable key.
                                <span key={i} className="output-line">
                                    <span className="output-number" aria-hidden="true">
                                        {i + 1}
                                    </span>
                                    {line || " "}
                                </span>
                            ))}
                        </code>
                    </pre>
                </div>
            )}
        </>
    );
}
