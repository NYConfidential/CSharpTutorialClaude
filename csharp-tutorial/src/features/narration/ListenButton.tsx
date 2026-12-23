import "./narration.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { SubsectionNode } from "../../types/lesson";
import { nodeInView } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { pageIdOf } from "../curriculum/pages";
import { findNode, selectModuleEntry } from "../lessons/lessonsSlice";
import { getSpeakingId, type Reading, speak, stopIfSpeaking, stopSpeaking, subscribe } from "./speech";
import { readableSubsections, subsectionSpeech } from "./speechText";
import { useEffect, useSyncExternalStore } from "react";

const reading = (node: SubsectionNode): Reading => ({ id: node.id, chunks: subsectionSpeech(node) });

/** Reads this subsection aloud, then goes on down the topic's page, one subsection after another. */
export function ListenButton({ node }: { node: SubsectionNode }) {
    const dispatch = useAppDispatch();
    const speaking = useSyncExternalStore(subscribe, getSpeakingId) === node.id;
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const content = useAppSelector((state) => selectModuleEntry(state, node.id.split(".")[0])?.content);

    // Stop when the reader picks another place or the subsection leaves the page.
    useEffect(() => () => stopIfSpeaking(node.id), [node.id, navigationCount]);

    /** The topic's next subsection, brought into view and marked in the contents menu; null after its last one. */
    function goOn(afterId: string): Reading | null {
        const topic = content && findNode(content, pageIdOf(afterId));
        const list = topic ? readableSubsections(topic) : [];
        const at = list.findIndex((s) => s.id === afterId);
        const next = at < 0 ? undefined : list[at + 1];

        if (!next) {
            return null;
        }

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(next.id)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
        dispatch(nodeInView(next.id));

        return reading(next);
    }

    return (
        <button
            type="button"
            className="part-button listen-button"
            aria-label={`${speaking ? "Stop listening" : "Listen"} to ${levelLabel(node.id)}`}
            title={speaking ? "Stop" : "Listen"}
            onClick={() => (speaking ? stopSpeaking() : speak(reading(node), goOn))}
        >
            <span aria-hidden="true">{speaking ? "■" : "▶"}</span>
        </button>
    );
}
