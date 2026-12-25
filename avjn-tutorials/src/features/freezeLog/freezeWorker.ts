/**
 * TEMPORARY (see log.ts). Runs beside the page, so it can still write the log while the page is frozen, and the record
 * survives the app being closed.
 */
import { pruneSessions, saveSession, type Session } from "./log";
import { type Beat, createWatch } from "./watch";

export type Message =
    | { type: "start"; device: string }
    | { type: "beat"; beat: Beat; page: string }
    | { type: "tap" | "problem"; text: string }
    | { type: "visible"; visible: boolean };

const MAX_TAPS = 40;
const MAX_PROBLEMS = 30;

const session: Session = { id: Date.now(), device: "", taps: [], problems: [] };
const watch = createWatch(Date.now());

function save() {
    // Storage can be full or blocked; the app carries on without a log.
    saveSession(session).catch(() => {});
}

function addProblem(line: { at: number; text: string }) {
    const same = session.problems.findIndex((p) => p.at === line.at);

    if (same >= 0) {
        session.problems[same] = line;
    } else {
        session.problems = [...session.problems, line].slice(-MAX_PROBLEMS);
    }

    save();
}

self.onmessage = ({ data }: MessageEvent<Message>) => {
    const now = Date.now();

    if (data.type === "beat") {
        watch.beat(data.beat, now, data.page);
    } else if (data.type === "visible") {
        watch.setVisible(data.visible, now);
    } else if (data.type === "tap") {
        session.taps = [...session.taps, { at: now, text: data.text }].slice(-MAX_TAPS);
        save();
    } else if (data.type === "problem") {
        addProblem({ at: now, text: data.text });
    } else if (data.type === "start") {
        session.device = data.device;
        save();
        pruneSessions().catch(() => {});
    }
};

let checkedAt = Date.now();

setInterval(() => {
    const now = Date.now();

    // This worker was itself put to sleep, as a phone does to an app in the background: start counting afresh.
    if (now - checkedAt > 10_000) {
        watch.setVisible(true, now);
    }

    checkedAt = now;
    const line = watch.check(now);

    if (line) {
        addProblem(line);
    }
}, 500);
