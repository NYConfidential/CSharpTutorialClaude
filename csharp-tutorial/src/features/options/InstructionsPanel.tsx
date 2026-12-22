import projectSettings from "../../../docs/project-settings.json";
import { CopyButton } from "./CopyButton";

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

/** The whole file, version included, as JSON that can be pasted into another project. */
const INSTRUCTIONS_TEXT = JSON.stringify(projectSettings, null, 4);

/**
 * The project's instructions, read-only. docs/project-settings.json is built into the app, so this always shows the
 * file as it was in that version, and anything added to the file shows here without a change to this code.
 */
export function InstructionsPanel() {
    const { version, ...sections } = projectSettings;

    return (
        <div className="instructions">
            <h4 className="font-group-heading">Instructions</h4>
            <CopyButton label="Copy instructions" text={INSTRUCTIONS_TEXT} />
            <p className="font-group-hint">
                How Claude works on this project. Read-only, from docs/project-settings.json, version {version}.
            </p>
            <InstructionsValue value={sections} level={5} />
        </div>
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
