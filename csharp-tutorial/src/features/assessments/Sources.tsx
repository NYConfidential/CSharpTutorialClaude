import { Tag } from "../../components/Tag";
import type { Source } from "../../types/lesson";

/** The sources line under a quiz list or interview page, in the same form lessons use. */
export function Sources({ sources }: { sources: Source[] }) {
    if (sources.length === 0) {
        return null;
    }

    return (
        <Tag name="Sources">
            <footer className="sources">
                Sources:{" "}
                {sources.map((source, i) => (
                    <span key={source.url}>
                        {i > 0 && ", "}
                        <a href={source.url} target="_blank" rel="noreferrer">
                            {source.name}
                        </a>{" "}
                        ({source.license})
                    </span>
                ))}
            </footer>
        </Tag>
    );
}
