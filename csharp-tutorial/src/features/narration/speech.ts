/**
 * Reading aloud with the browser's own speech synthesis. One thing is read at a time; `id` names it, so its button
 * can show "Stop". The voice is whatever the reader's device provides.
 */

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

let speakingId: string | null = null;
/** Goes up on every start and stop, so late events from a cancelled reading are ignored. */
let run = 0;
/** Chrome can drop the events of an utterance nothing refers to. */
let queued: SpeechSynthesisUtterance[] = [];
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

export function stopSpeaking() {
    if (speakingId !== null) {
        run += 1;
        queued = [];
        window.speechSynthesis.cancel();
        setSpeaking(null);
    }
}

export function stopIfSpeaking(id: string) {
    if (speakingId === id) {
        stopSpeaking();
    }
}

/** Call from a tap or key press: iOS only starts speech from one. */
export function speak(id: string, chunks: string[]) {
    const mine = ++run;
    window.speechSynthesis.cancel();

    const finish = () => {
        if (mine === run) {
            stopSpeaking();
        }
    };

    queued = chunks.map((text) => {
        const utterance = new SpeechSynthesisUtterance(text);
        // The tutorials are in English, whatever the device's own language.
        utterance.lang = "en-US";
        utterance.onerror = finish;
        return utterance;
    });

    const last = queued.at(-1);

    if (!last) {
        return;
    }

    last.onend = finish;
    setSpeaking(id);
    queued.forEach((utterance) => window.speechSynthesis.speak(utterance));
}

// Some browsers go on speaking after the page is left or reloaded. Back and Forward leave the place being read too.
if (canSpeak) {
    window.addEventListener("pagehide", stopSpeaking);
    window.addEventListener("popstate", stopSpeaking);
}
