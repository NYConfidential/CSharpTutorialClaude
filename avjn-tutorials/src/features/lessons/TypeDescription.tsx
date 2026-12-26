import { breakable } from "../../components/breakable";
import { StatusMessage } from "../../components/StatusMessage";
import { Tag } from "../../components/Tag";
import type { TypeDeclaration } from "../../types/lesson";
import { richText } from "./RichText";
import { definitionKey } from "./typeDefinitions";
import { fetchDescriptions } from "./typeDescriptions";
import { useEffect, useState } from "react";

/** Text between backticks is code. */
function withCode(text: string) {
    return text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 0 ? part : <code key={i}>{breakable(part)}</code>));
}

/** What a type is for, under its own header inside the type. It starts open, and its file is read on first showing. */
export function TypeDescription({
    declaration,
    id,
    open,
    shown,
    onToggle,
}: {
    declaration: TypeDeclaration;
    id: string;
    open: boolean;
    /** Whether the type around it is open, so that the reader can see it. */
    shown: boolean;
    onToggle: () => void;
}) {
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    const wanted = open && shown && text === null && !failed;

    useEffect(() => {
        if (wanted) {
            fetchDescriptions().then(
                (all) => setText(all[definitionKey(declaration)] ?? "No description yet."),
                () => setFailed(true),
            );
        }
    }, [wanted, declaration]);

    function toggle() {
        onToggle();
        // Opening it again retries a load that failed.
        setFailed(false);
    }

    return (
        <Tag name="TypeDescription">
            <div className="type-description">
                <Tag name="DescriptionToggle">
                    <button type="button" className="disclosure" aria-expanded={open} aria-controls={id} onClick={toggle}>
                        Description
                    </button>
                </Tag>
                <div id={id} className="type-description-text" hidden={!open}>
                    {failed ? (
                        <StatusMessage tone="error">The description could not be loaded. Close and open it again.</StatusMessage>
                    ) : text === null ? (
                        open && <StatusMessage>Loading…</StatusMessage>
                    ) : (
                        richText(text, withCode)
                    )}
                </div>
            </div>
        </Tag>
    );
}
