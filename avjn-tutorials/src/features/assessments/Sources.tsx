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
                <summary>Sources</summary>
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
