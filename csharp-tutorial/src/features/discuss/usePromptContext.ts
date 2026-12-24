import { useAppSelector } from "../../app/hooks";
import { LEVEL_PREFIXES, levelLabel, levelPath } from "../curriculum/levelLabels";
import { findNode } from "../lessons/lessonsSlice";
import { useMemo } from "react";

/**
 * The level path and the titles of every level above and including a node, for a "Discuss with Claude" prompt,
 * e.g. "M13.L5.T2.S1.Ss1" and ["M13: …", "M13.L5: …", …], and each level's badge and title as the menu
 * shows them, e.g. ["M13 …", "L5 …", …].
 */
export function usePromptContext(nodeId: string): { path: string; trail: string[]; crumbs: string[] } {
    const moduleId = nodeId.split(".")[0];
    const content = useAppSelector((state) => state.lessons.byModuleId[moduleId]?.content ?? null);

    return useMemo(() => {
        const parts = nodeId.split(".");
        const trail: string[] = [];
        const crumbs: string[] = [];

        for (let depth = 1; depth <= parts.length && depth <= LEVEL_PREFIXES.length; depth++) {
            const id = parts.slice(0, depth).join(".");
            const node = content ? findNode(content, id) : null;

            if (node) {
                trail.push(`${levelPath(id)}: ${node.title}`);
                crumbs.push(`${levelLabel(id)} ${node.title}`);
            }
        }

        return { path: levelPath(nodeId), trail, crumbs };
    }, [content, nodeId]);
}
