import { assessmentKindOf } from "../../types/assessment";
import { levelLabel, levelPath, levelPathTitle } from "./levelLabels";

interface Props {
    id: string;
    /** "own" shows only the node's label (Ss1); "path" shows the whole path (M13 L5 T2 S1 Ss1). */
    variant?: "own" | "path";
}

/** A small tag such as "L5" or "Ss1"; hovering it shows the full path. */
export function LevelLabel({ id, variant = "own" }: Props) {
    const path = levelPath(id);
    const kind = assessmentKindOf(id);
    return (
        <span className={kind ? `level-label level-${kind}` : "level-label"} title={`${path} — ${levelPathTitle(id)}`}>
            {variant === "own" ? levelLabel(id) : path}
        </span>
    );
}
