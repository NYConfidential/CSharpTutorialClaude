import "./narration.css";
import { useAppSelector } from "../../app/hooks";
import type { SubsectionNode } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { getSpeakingId, speak, stopIfSpeaking, stopSpeaking, subscribe } from "./speech";
import { subsectionSpeech } from "./speechText";
import { useEffect, useSyncExternalStore } from "react";

export function ListenButton({ node }: { node: SubsectionNode }) {
    const speaking = useSyncExternalStore(subscribe, getSpeakingId) === node.id;
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);

    // Stop when the reader picks another place or the subsection leaves the page.
    useEffect(() => () => stopIfSpeaking(node.id), [node.id, navigationCount]);

    return (
        <button
            type="button"
            className="part-button listen-button"
            aria-label={`${speaking ? "Stop listening" : "Listen"} to ${levelLabel(node.id)}`}
            onClick={() => (speaking ? stopSpeaking() : speak(node.id, subsectionSpeech(node)))}
        >
            <span aria-hidden="true">{speaking ? "■" : "▶"}</span>
            {speaking ? "Stop" : "Listen"}
        </button>
    );
}
