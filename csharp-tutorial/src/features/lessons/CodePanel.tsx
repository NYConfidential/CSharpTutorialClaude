import { useAppSelector } from "../../app/hooks";
import type { CodeExample } from "../../types/lesson";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import type { BuiltPrompt, DiscussMode } from "../discuss/prompts";
import { openOverlay } from "../navigation/history";
import { CodeFullScreen } from "./CodeFullScreen";
import { useCodeAtWidth } from "./codeWidths";
import { CodeWidthScale } from "./CodeWidthScale";
import { highlightCode } from "./highlight";
import { useBoxCodeWidth } from "./useBoxCodeWidth";
import { useCommentsFit } from "./useCommentsFit";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";

interface Props {
    example: CodeExample;
    /** The label above the box, such as "Example 1" or "Exercise starter". */
    label: string;
    /** Page element id, so a deep link can scroll to this box. */
    anchorId?: string;
    /** Builds the "Discuss with Claude" prompt; without it the box has no such button. */
    discuss?: (mode: DiscussMode) => BuiltPrompt;
}

export function CodePanel({ example: given, label, anchorId, discuss }: Props) {
    // Only C# is laid out again for another width, so only a C# box has a scale.
    const isCSharp = given.language === "csharp" || given.language === "";
    // The code as formatted for the box's own width, which starts at the one in Options > Code; Discuss with Claude
    // still sends it as written.
    const box = useBoxCodeWidth();
    const code = useCodeAtWidth(given.code, box.width);
    const example = { ...given, code };
    const html = useMemo(() => highlightCode(example.code, example.language), [example.code, example.language]);
    const fullScreenButton = useAppSelector((state) => state.fontSettings.current.codeFullScreen);
    const [fullScreen, setFullScreen] = useState(false);
    const openerRef = useRef<HTMLButtonElement>(null);
    const overlayRef = useRef<ReturnType<typeof openOverlay> | null>(null);

    // A box that leaves the page with its view open, as on a jump from the browser's history list, lets the step go.
    useEffect(() => () => overlayRef.current?.release(), []);

    function openFullScreen() {
        // The view is a step in the browser's history, so Back closes it.
        overlayRef.current = openOverlay(() => {
            overlayRef.current = null;
            setFullScreen(false);
        });
        setFullScreen(true);
    }

    return (
        <figure className="code-panel" id={anchorId}>
            <figcaption>
                <span className="code-label">{label}</span>
                {example.title && <span className="code-title">{example.title}</span>}
                <span className="code-actions">
                    {fullScreenButton && (
                        <button
                            ref={openerRef}
                            type="button"
                            className="code-action-button"
                            aria-label={`Show ${label} full screen`}
                            title="Full screen"
                            onClick={openFullScreen}
                        >
                            <ExpandIcon />
                            <span>Full screen</span>
                        </button>
                    )}
                    {discuss && <DiscussWithClaude build={discuss} kind="example" subject={label} />}
                </span>
            </figcaption>
            {isCSharp && <CodeWidthScale label={label} box={box} />}
            <CodeBody example={example} html={html} pending={box.pending} guide={isCSharp ? box.scale : null} />
            {fullScreen && (
                <CodeFullScreen
                    label={label}
                    title={example.title}
                    discuss={discuss}
                    opener={openerRef}
                    onDismiss={() => overlayRef.current?.dismiss()}
                >
                    {isCSharp && <CodeWidthScale label={label} box={box} />}
                    <CodeBody example={example} html={html} pending={box.pending} guide={isCSharp ? box.scale : null} />
                </CodeFullScreen>
            )}
        </figure>
    );
}

/** The code and, when it has one, its numbered output: in the box on the page and in the full-screen view alike. */
function CodeBody({
    example,
    html,
    pending,
    guide,
}: {
    example: CodeExample;
    html: string | null;
    pending: boolean;
    /** Where the box's width line stands, in characters from the start of a line; null for no line. */
    guide: number | null;
}) {
    const guideClass = guide === null ? "" : " code-guide";
    // The line is drawn after that many characters of the code font, so it stands where they end, letter spacing too.
    const guideStyle = guide === null ? undefined : ({ "--code-guide": `"${"0".repeat(guide)}"` } as CSSProperties);

    const codeRef = useRef<HTMLPreElement>(null);
    useCommentsFit(codeRef, html);

    return (
        <>
            <pre ref={codeRef} className={`code-island${pending ? " code-pending" : ""}`}>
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

/** Four corners pointing out. */
function ExpandIcon() {
    return (
        <svg className="code-action-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path
                d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
