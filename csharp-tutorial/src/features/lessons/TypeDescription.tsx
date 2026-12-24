import { StatusMessage } from "../../components/StatusMessage";
import type { TypeDeclaration } from "../../types/lesson";
import { richText } from "./RichText";
import { definitionKey } from "./typeDefinitions";
import { fetchDescriptions } from "./typeDescriptions";
import { useState } from "react";

/** Text between backticks is code. */
function withCode(text: string) {
    return text.split(/`([^`]+)`/).map((part, i) => (i % 2 === 0 ? part : <code key={i}>{part}</code>));
}

/** What a type is for, under its own header inside the type. It starts closed, and its file is read on first opening. */
export function TypeDescription({ declaration, id }: { declaration: TypeDeclaration; id: string }) {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    function toggle() {
        setOpen(!open);

        if (!open && text === null) {
            setFailed(false);
            fetchDescriptions().then(
                (all) => setText(all[definitionKey(declaration)] ?? "No description yet."),
                () => setFailed(true),
            );
        }
    }

    return (
        <div className="type-description">
            <button type="button" className="disclosure" aria-expanded={open} aria-controls={id} onClick={toggle}>
                Description
            </button>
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
    );
}
