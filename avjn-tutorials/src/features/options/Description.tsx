import { Tag } from "../../components/Tag";
import type { ReactNode } from "react";

/** A description in the Options window: closed until its short name is tapped, so that the settings stay in view. */
export function Description({ name, children }: { name: string; children: ReactNode }) {
    return (
        <Tag name="Description">
            <details className="description">
                <summary>{name}</summary>
                <div className="description-text">{children}</div>
            </details>
        </Tag>
    );
}
