import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { listPages, pageIdOf } from "../curriculum/pages";
import { leaveMenuStep } from "../navigation/history";
import { findNode, selectModuleEntry } from "./lessonsSlice";

interface Target {
    id: string;
    label: string;
    title: string;
}

/**
 * The "Skip if you know this" button of every subsection, leading to whatever comes next: the next subsection of its section,
 * else the topic's next section, else the next page, as with the Next button. It names where it goes, e.g. "Ss2", "S2"
 * or "T3". On the tutorial's very last subsection there is nowhere to go, so there is none.
 */
export function SkipButton({ id, onPick }: { id: string; onPick: () => void }) {
    const dispatch = useAppDispatch();
    const modules = useAppSelector((state) => state.curriculum.data?.modules ?? []);
    const content = useAppSelector((state) => selectModuleEntry(state, id.split(".")[0])?.content);

    function nextTarget(): Target | null {
        const pageId = pageIdOf(id);
        const section = content && findNode(content, id.split(".").slice(0, 4).join("."));
        const topic = content && findNode(content, pageId);

        for (const parent of [section, topic]) {
            if (parent && parent.level !== "subsection") {
                const at = parent.children.findIndex((child) => id === child.id || id.startsWith(`${child.id}.`));
                const next = at < 0 ? undefined : parent.children[at + 1];

                if (next) {
                    return { id: next.id, label: levelLabel(next.id), title: next.title };
                }
            }
        }

        const pages = listPages(modules);
        const at = pages.findIndex((page) => page.id === pageId);
        const page = at < 0 ? undefined : pages[at + 1];

        if (!page) {
            return null;
        }

        // A lesson number alone would not say that the module has changed.
        const label =
            page.module.id === id.split(".")[0] ? levelLabel(page.id) : `${levelLabel(page.module.id)} ${levelLabel(page.id)}`;

        return { id: page.id, label, title: page.title };
    }

    const target = nextTarget();

    if (!target) {
        return null;
    }

    return (
        <Tag name="SkipButton">
            <div className="subsection-tags">
                <button
                    type="button"
                    className="skip-tag skip-button"
                    title={`Go to ${target.label}: ${target.title}`}
                    aria-label={`Skip if you know this: go to ${target.label}, ${target.title}`}
                    onClick={() => {
                        // The same steps as picking the place in the menu, so Back returns here.
                        leaveMenuStep(target.id);
                        dispatch(nodeSelected(target.id));
                        onPick();
                    }}
                >
                    Skip if you know this <span aria-hidden="true">→</span> {target.label}
                </button>
            </div>
        </Tag>
    );
}
