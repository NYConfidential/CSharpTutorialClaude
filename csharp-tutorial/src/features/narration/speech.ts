/**
 * Reading aloud with the browser's own speech synthesis. One thing is read at a time; `id` names it, so its button
 * can show "Stop". The voice is whatever the reader's device provides.
 */

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

let speakingId: string | null = null;
/** Goes up on every start and stop, so late events from a cancelled reading are ignored. */
let run = 0;
/** Taken up by each sentence as it starts, so a change is heard from the next one. */
let rate = 1;
/** Chrome can drop the events of an utterance nothing refers to. */
const held: SpeechSynthesisUtterance[] = [];
const listeners = new Set<() => void>();

function setSpeaking(id: string | null) {
    speakingId = id;
    listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export const getSpeakingId = () => speakingId;

export function setSpeechRate(value: number) {
    rate = value;
}

export function stopSpeaking() {
    if (speakingId !== null) {
        run += 1;
        held.length = 0;
        window.speechSynthesis.cancel();
        setSpeaking(null);
    }
}

export function stopIfSpeaking(id: string) {
    if (speakingId === id) {
        stopSpeaking();
    }
}

/** What is read under one name. */
export interface Reading {
    id: string;
    chunks: string[];
}

/**
 * Call from a tap or key press: iOS only starts speech from one. When a reading ends by itself, `after` names the one
 * to go on with, or null to stop there.
 */
export function speak(first: Reading, after: (id: string) => Reading | null) {
    const mine = ++run;
    window.speechSynthesis.cancel();

    const finish = () => {
        if (mine === run) {
            stopSpeaking();
        }
    };

    // One sentence is handed over at a time, so each takes the speed chosen by then.
    const speakFrom = (reading: Reading, index: number) => {
        const utterance = new SpeechSynthesisUtterance(reading.chunks[index]);
        // The tutorials are in English, whatever the device's own language.
        utterance.lang = "en-US";
        utterance.rate = rate;
        utterance.onerror = finish;
        utterance.onend = () => {
            if (mine !== run) {
                return;
            }
            if (index + 1 < reading.chunks.length) {
                speakFrom(reading, index + 1);
                return;
            }
            const next = after(reading.id);

            if (next) {
                setSpeaking(next.id);
                speakFrom(next, 0);
            } else {
                finish();
            }
        };
        held.splice(0, held.length, utterance);
        window.speechSynthesis.speak(utterance);
    };

    setSpeaking(first.id);
    speakFrom(first, 0);
}

// Some browsers go on speaking after the page is left or reloaded. Back and Forward leave the place being read too.
if (canSpeak) {
    window.addEventListener("pagehide", stopSpeaking);
    window.addEventListener("popstate", stopSpeaking);
}
