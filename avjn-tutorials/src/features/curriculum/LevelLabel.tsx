import { useAppDispatch } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { assessmentKindOf } from "../../types/assessment";
import { menuRevealRequested } from "./curriculumSlice";
import { levelLabel, levelPath, levelPathTitle } from "./levelLabels";

interface Props {
    id: string;
    /** "own" shows only the node's label (Ss1); "path" shows the whole path (M13 L5 T2 S1 Ss1). */
    variant?: "own" | "path";
    /** Makes the tag a button that shows its item in the contents menu, for the headings on a page. */
    reveal?: boolean;
}

// Loaded apart from the first screen's styles, which are at their limit.
void import("./levelMenu.css");

/** A small tag such as "L5" or "Ss1"; hovering it shows the full path. */
export function LevelLabel({ id, variant = "own", reveal = false }: Props) {
    const dispatch = useAppDispatch();
    const path = levelPath(id);
    const kind = assessmentKindOf(id);
    const className = kind ? `level-label level-${kind}` : "level-label";
    const text = variant === "own" ? levelLabel(id) : path;
    const spelled = levelPathTitle(id);
    const level = kind ? undefined : id.split(".").length;

    if (!reveal) {
        return (
            <Tag name="LevelLabel">
                <span
                    className={className}
                    data-level={level}
                    data-path={variant === "path" || undefined}
                    title={`${path} — ${spelled}`}
                >
                    {text}
                </span>
            </Tag>
        );
    }

    return (
        <Tag name="LevelLabel">
            <button
                type="button"
                className={`${className} level-link level-menu`}
                data-level={level}
                data-path={variant === "path" || undefined}
                aria-label={`${text}: show ${spelled} in the contents menu`}
                title={`${path} — ${spelled}. Show it in the contents menu.`}
                onClick={() => dispatch(menuRevealRequested(id))}
            >
                {text}
            </button>
        </Tag>
    );
}
