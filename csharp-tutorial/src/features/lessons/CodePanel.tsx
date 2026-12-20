import type { CodeExample } from "../../types/lesson";
import { highlightCode } from "./highlight";
import { useMemo } from "react";

interface Props {
    example: CodeExample;
    /** The label above the box, such as "Example 1" or "Exercise starter". */
    label: string;
}

export function CodePanel({ example, label }: Props) {
    const html = useMemo(() => highlightCode(example.code, example.language), [example.code, example.language]);

    return (
        <figure className="code-panel">
            <figcaption>
                <span className="code-label">{label}</span>
                {example.title && <span className="code-title">{example.title}</span>}
            </figcaption>
            <pre className="code-island">
                {html === null ? (
                    <code className={`language-${example.language}`}>{example.code}</code>
                ) : (
                    // highlight.js escapes the code, so this HTML holds only its own <span> tags.
                    <code className={`hljs language-${example.language}`} dangerouslySetInnerHTML={{ __html: html }} />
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
        </figure>
    );
}
