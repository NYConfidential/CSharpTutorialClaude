/**
 * Reading aloud with the browser's own speech synthesis. One thing is read at a time; `id` names it, so its button
 * can show "Stop". The voice is whatever the reader's device provides.
 */

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

let speakingId: string | null = null;
let paused = false;
/** Goes up whenever an utterance starts or is dropped, so late events from a cancelled one are ignored. */
let turn = 0;
/** Speaks on from the place reached; set by each reading. */
let carryOn = () => {};
/** Taken up by each sentence as it starts, so a change is heard from the next one. */
let rate = 1;
/** The chosen voice's voiceURI, "" for the device's default; taken up like the rate. */
let voiceUri = "";
/** Chrome can drop the events of an utterance nothing refers to. */
const held: SpeechSynthesisUtterance[] = [];
const listeners = new Set<() => void>();

function setSpeaking(id: string | null, isPaused = false) {
    speakingId = id;
    paused = isPaused;
    listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export type Status = "idle" | "playing" | "paused";

export const statusOf = (id: string): Status => (speakingId !== id ? "idle" : paused ? "paused" : "playing");

export function setSpeechRate(value: number) {
    rate = value;
}

export function setSpeechVoice(value: string) {
    voiceUri = value;
}

function readVoices(): SpeechSynthesisVoice[] {
    const all = window.speechSynthesis.getVoices?.() ?? [];

    return [...new Map(all.map((voice) => [voice.voiceURI, voice])).values()];
}

let voices: SpeechSynthesisVoice[] = [];

/** The same array until the voices change, as useSyncExternalStore needs. */
export function getVoiceList() {
    const found = canSpeak ? readVoices() : [];

    if (found.length !== voices.length || found.some((voice, i) => voice.voiceURI !== voices[i].voiceURI)) {
        voices = found;
    }

    return voices;
}

const voiceListeners = new Set<() => void>();

/** Browsers may load their voices after the page. */
export function subscribeVoices(listener: () => void) {
    voiceListeners.add(listener);
    window.speechSynthesis.addEventListener?.("voiceschanged", listener);
    return () => {
        voiceListeners.delete(listener);
        window.speechSynthesis.removeEventListener?.("voiceschanged", listener);
    };
}

/** Asks the browser for its voices again, for one installed since that it did not announce. Returns how many it has. */
export function refreshVoices(): number {
    const count = getVoiceList().length;
    voiceListeners.forEach((listener) => listener());
    return count;
}

/** The name a voice sample is read under. */
export const SAMPLE_ID = "voice-sample";

export function stopSpeaking() {
    if (speakingId !== null) {
        turn += 1;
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
 * The engine's own pause() is not used: Chrome on Android drops the reading instead. Pausing cancels, and resuming
 * speaks the rest of the sentence from the last word begun, or all of it with a voice that reports no words.
 */
export function pauseSpeaking() {
    if (speakingId !== null && !paused) {
        turn += 1;
        held.length = 0;
        window.speechSynthesis.cancel();
        setSpeaking(speakingId, true);
    }
}

/** Call from a tap or key press, as for speak. */
export function resumeSpeaking() {
    if (speakingId !== null && paused) {
        setSpeaking(speakingId);
        carryOn();
    }
}

/**
 * Call from a tap or key press: iOS only starts speech from one. When a reading ends by itself, `after` names the one
 * to go on with, or null to stop there.
 */
export function speak(first: Reading, after: (id: string) => Reading | null) {
    window.speechSynthesis.cancel();

    // One sentence is handed over at a time, so each takes the speed chosen by then.
    const speakFrom = (reading: Reading, index: number, offset: number) => {
        const mine = ++turn;
        const utterance = new SpeechSynthesisUtterance(reading.chunks[index].slice(offset));
        // The tutorials are in English, whatever the device's own language.
        utterance.lang = "en-US";
        utterance.rate = rate;
        const voice = getVoiceList().find((v) => v.voiceURI === voiceUri);

        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        }
        carryOn = () => speakFrom(reading, index, offset);
        utterance.onboundary = (event) => {
            if (mine === turn && event.name === "word") {
                carryOn = () => speakFrom(reading, index, offset + event.charIndex);
            }
        };
        utterance.onerror = () => {
            if (mine === turn) {
                stopSpeaking();
            }
        };
        utterance.onend = () => {
            if (mine !== turn) {
                return;
            }
            if (index + 1 < reading.chunks.length) {
                speakFrom(reading, index + 1, 0);
                return;
            }
            const next = after(reading.id);

            if (next) {
                setSpeaking(next.id);
                speakFrom(next, 0, 0);
            } else {
                stopSpeaking();
            }
        };
        held.splice(0, held.length, utterance);
        window.speechSynthesis.speak(utterance);
    };

    setSpeaking(first.id);
    speakFrom(first, 0, 0);
}

// Some browsers go on speaking after the page is left or reloaded. Back and Forward leave the place being read too.
if (canSpeak) {
    window.addEventListener("pagehide", stopSpeaking);
    window.addEventListener("popstate", stopSpeaking);
}
