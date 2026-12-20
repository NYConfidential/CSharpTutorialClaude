import type { CodeExample } from "../../types/lesson";

interface Props {
    example: CodeExample;
}

export function CodePanel({ example }: Props) {
    return (
        <figure className="code-panel">
            <figcaption>{example.title}</figcaption>
            <pre>
                <code className={`language-${example.language}`}>{example.code}</code>
            </pre>
            {example.expectedOutput && (
                <div className="code-output">
                    <span>Output</span>
                    <pre>{example.expectedOutput}</pre>
                </div>
            )}
        </figure>
    );
}
