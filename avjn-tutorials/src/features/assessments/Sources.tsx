import { Tag } from "../../components/Tag";
import type { Source } from "../../types/lesson";

// Loaded apart from the first screen's styles, which are at their limit.
void import("./sources.css");

/** The sources under a subsection, a quiz list or interview questions, closed to start with. */
export function Sources({ sources }: { sources: Source[] }) {
    if (sources.length === 0) {
        return null;
    }

    return (
        <Tag name="Sources">
            <details className="sources">
                <summary>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 6c-2-1.5-5-2-9-1v14c4-1 7-.5 9 1 2-1.5 5-2 9-1V5c-4-1-7-.5-9 1zm0 0v14" />
                    </svg>
                    Sources
                </summary>
                <ul>
                    {sources.map((source) => (
                        <li key={source.url}>
                            <a href={source.url} target="_blank" rel="noreferrer">
                                {source.name}
                            </a>{" "}
                            ({source.license})
                        </li>
                    ))}
                </ul>
            </details>
        </Tag>
    );
}
