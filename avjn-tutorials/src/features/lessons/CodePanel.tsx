import { useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { CodeExample } from "../../types/lesson";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { type BuiltPrompt, CODE_MODES, type CodeDiscussMode, SUBSECTION_MODES } from "../discuss/prompts";
import { RefText } from "../refs/RefText";
import { CodeFullScreen } from "./CodeFullScreen";
import { FullScreenButton } from "./FullScreenButton";
import { useCommentsFit } from "./useCommentsFit";
import { useFullScreen } from "./useFullScreen";
import { type ShowBox, useShowBox } from "./useShowBox";
import { useShownCode } from "./useShownCode";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";

// The collapse buttons' styles load apart from the first screen's, which are at their limit.
void import("./collapse.css");

interface Props {
    example: CodeExample;
    /** The label above the box, such as "Example 1" or "Exercise starter". */
    label: string;
    /** Page element id, so a deep link can scroll to this box. */
    anchorId?: string;
    /** Builds the "Discuss with Claude" prompt; without it the box has no such button. */
    discuss?: (mode: CodeDiscussMode) => BuiltPrompt;
    /** What the Discuss button says it is about, for a box without a Show box. */
    discussKind?: "declaration";
    /** Gives the box a Show box; without it the code is always on the page. */
    showBox?: ShowBox;
    /** Text above the code, as an exercise's description is. */
    description?: ReactNode;
    /** Shown above the code on the page, and not in full screen. */
    intro?: ReactNode;
    /** Makes the label a button that opens and closes the box, as a type definition's header is. */
    collapse?: { open: boolean; contentId: string; onToggle: () => void };
}

/**
 * A code box. With a Show box, the caption holds the label, Show, Discuss and the full-screen button on one line, and
 * the title, the description and the code appear when it is ticked. Full screen holds them all either way.
 */
export function CodePanel({
    example: given,
    label,
    anchorId,
    discuss,
    discussKind,
    showBox,
    description,
    intro,
    collapse,
}: Props) {
    const { example, html, guide } = useShownCode(given);
    const fullScreenButton = useAppSelector((state) => state.fontSettings.current.codeFullScreen);
    const [shown, setShown] = useShowBox(showBox, anchorId);
    const { open, opener, show: openFullScreen, dismiss } = useFullScreen();

    const kind = discussKind ?? showBox?.kind ?? "example";
    // A declaration's prompt names the type and sends no code, so its menu says so, as a subsection's does.
    const modes = discussKind ? SUBSECTION_MODES : CODE_MODES;

    // On the page a shown box is collapsed in two steps: first its description, then all of it.
    const [textClosed, setTextClosed] = useState(false);
    const hasText = Boolean(description || example.title);
    const step = hasText && example.code && !textClosed ? "description" : kind === "exercise" ? "exercise" : "example";

    function show(next: boolean) {
        setTextClosed(false);
        setShown(next);
    }

    function collapseStep() {
        if (step === "description") {
            setTextClosed(true);
        } else {
            show(false);
        }
    }

    // An exercise may have no starter code, only its description.
    const text = description && (
        <p className="code-description">{typeof description === "string" ? <RefText text={description} /> : description}</p>
    );

    const code = example.code && <CodeBody example={example} html={html} guide={guide} />;

    const body = (
        <>
            {text}
            {code}
        </>
    );

    return (
        <Tag name="CodePanel">
            <figure className={`code-panel${showBox ? " code-toggle" : ""}`} id={anchorId}>
                <Tag name="Caption">
                    <figcaption>
                        {collapse ? (
                            <Tag name="CollapseButton">
                                <button
                                    type="button"
                                    className="code-label disclosure"
                                    aria-expanded={collapse.open}
                                    aria-controls={collapse.contentId}
                                    onClick={collapse.onToggle}
                                >
                                    {/* A long namespace wraps after a dot rather than inside a word. */}
                                    <span>{label.replaceAll(".", ".\u200B")}</span>
                                </button>
                            </Tag>
                        ) : (
                            <span className="code-label">{label}</span>
                        )}
                        {!collapse && shown && !textClosed && example.title && (
                            <span className="code-title">{example.title}</span>
                        )}
                        <span className="code-actions">
                            {showBox && (
                                <Tag name="ShowCheckbox">
                                    <label className="code-show">
                                        <input type="checkbox" checked={shown} onChange={(e) => show(e.target.checked)} />
                                        Show
                                    </label>
                                </Tag>
                            )}
                            {discuss && <DiscussWithClaude build={discuss} kind={kind} subject={label} modes={modes} />}
                            {fullScreenButton && <FullScreenButton label={label} opener={opener} onClick={openFullScreen} />}
                        </span>
                    </figcaption>
                </Tag>
                {collapse ? (
                    <div id={collapse.contentId} hidden={!collapse.open}>
                        {collapse.open && (
                            <>
                                {intro}
                                {body}
                            </>
                        )}
                    </div>
                ) : (
                    shown && (
                        <>
                            {!textClosed && text}
                            {code}
                            {showBox && (
                                <Tag name="CollapseButton">
                                    <button type="button" className="button box-collapse" onClick={collapseStep}>
                                        Collapse {step}
                                    </button>
                                </Tag>
                            )}
                        </>
                    )
                )}
                {open && (
                    <CodeFullScreen
                        label={label}
                        title={example.title}
                        discuss={discuss}
                        kind={kind}
                        opener={opener}
                        onDismiss={dismiss}
                    >
                        {body}
                    </CodeFullScreen>
                )}
            </figure>
        </Tag>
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
            <Tag name="Code">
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
            </Tag>
            {example.expectedOutput && (
                <Tag name="Output">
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
                </Tag>
            )}
        </>
    );
}
