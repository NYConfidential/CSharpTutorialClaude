import sharedRules from "../../../../docs/rules.json";
import tutorialRules from "../../../docs/tutorial-rules.json";
import { Tag } from "../../components/Tag";
import { highlightCode } from "../lessons/highlight";
import { CopyButton } from "./CopyButton";
import { useState } from "react";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** Words in the file's keys that are written in capitals. */
const ACRONYMS = new Set(["ui", "pr", "ci", "api"]);

/** "discussFirst" becomes "Discuss first" and "uiWork" becomes "UI work". */
function headingFor(key: string): string {
    const words = key
        .replace(/([a-z\d])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .split(/[\s_-]+/)
        .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : word));

    const text = words.join(" ");
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The text view as plain text: "#" marks headings, one more for each level, and "-" marks bullets. */
function toText(value: JsonValue, level: number): string {
    if (Array.isArray(value)) {
        return value
            .map((item) => `- ${typeof item === "object" ? toText(item, level).replaceAll("\n", "\n  ") : String(item)}`)
            .join("\n");
    }
    if (typeof value === "object" && value !== null) {
        return Object.entries(value)
            .map(([key, child]) => `${"#".repeat(level)} ${headingFor(key)}\n\n${toText(child, level + 1)}`)
            .join("\n\n");
    }
    return String(value);
}

// The rules every project in the repository follows, then the ones only the tutorials have.
const { version, ...ownSections } = tutorialRules;
const sections = { workingStyle: sharedRules.workingStyle, ...ownSections };
const projectSettings = { version, ...sections };

type View = "text" | "json";

/** What the copy button copies in each view. The JSON is both files together, version included. */
const COPIES: Record<View, string> = {
    text: `# Instructions\n\n${toText(sections, 2)}\n`,
    json: JSON.stringify(projectSettings, null, 4),
};

const JSON_HTML = highlightCode(COPIES.json, "json") ?? "";

const VIEW_NAMES: Record<View, string> = { text: "text", json: "JSON" };

/**
 * The project's instructions, read-only, as text or as JSON. The repository's docs/rules.json and the app's
 * docs/tutorial-rules.json are built into the app, so this always shows the files as they were in that version, and
 * anything added to them shows here without a change to this code.
 */
export function InstructionsPanel() {
    const [view, setView] = useState<View>("text");

    return (
        <Tag name="InstructionsPanel">
            <div className="instructions">
                <h4 className="font-group-heading">Instructions</h4>
                <div className="instructions-actions">
                    {(["text", "json"] as const).map((option) => (
                        <Tag key={option} name="ViewButton">
                            <button
                                type="button"
                                className="copy-button"
                                aria-pressed={view === option}
                                onClick={() => setView(option)}
                            >
                                View {VIEW_NAMES[option]}
                            </button>
                        </Tag>
                    ))}
                    {/* The key drops the "Copied" of the other view. */}
                    <CopyButton key={view} label={`Copy ${VIEW_NAMES[view]}`} text={COPIES[view]} />
                </div>
                <p className="font-group-hint">
                    How Claude works on this project. Read-only, from docs/rules.json and docs/tutorial-rules.json, version{" "}
                    {version}.
                </p>
                {view === "text" ? (
                    <InstructionsValue value={sections} level={5} />
                ) : (
                    <pre className="instructions-json" dangerouslySetInnerHTML={{ __html: JSON_HTML }} />
                )}
            </div>
        </Tag>
    );
}

/** An object becomes headings with their content, a list becomes bullets and anything else a paragraph. */
function InstructionsValue({ value, level }: { value: JsonValue; level: 5 | 6 }) {
    if (Array.isArray(value)) {
        return (
            <ul>
                {value.map((item) => (
                    <li key={JSON.stringify(item)}>
                        {typeof item === "object" ? <InstructionsValue value={item} level={6} /> : String(item)}
                    </li>
                ))}
            </ul>
        );
    }
    if (typeof value === "object" && value !== null) {
        const Heading = `h${level}` as const;
        return Object.entries(value).map(([key, child]) => (
            <section key={key}>
                <Heading>{headingFor(key)}</Heading>
                <InstructionsValue value={child} level={6} />
            </section>
        ));
    }
    return <p>{String(value)}</p>;
}
