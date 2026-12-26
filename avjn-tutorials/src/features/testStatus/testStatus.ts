/**
 * Whether the tests that run after a deploy failed on the live site. An open page is told by the deploy workflow's
 * message; a page opened or shown later asks GitHub, which needs no sign-in while the repository is public. Nothing
 * runs on a timer. Loaded after the first screen, to keep a phone's first download small.
 */
import { showNotice } from "../../app/updateCheck";
import { BugRow } from "./BugRow";
import { createElement } from "react";

const RUNS_URL =
    "https://api.github.com/repos/nyconfidential/avjn-tutorials-repo/actions/workflows/deploy.yml/runs?branch=dev&event=push&status=completed&per_page=5";

/** The project chat, where a fix is approved. */
const CHAT_URL = "https://claude.ai/code/project/chan_01No5MTfDcG75UKdafX4e4Wn";
export const APPROVE_TEXT = "Approve fix";

/** The failed run the reader has answered, so its bar stays closed. A later failed run shows the bar again. */
const ANSWERED_KEY = "tutorial:bug-answered";

/** The newest run heard about. */
let latest = { run: 0, failed: false };
/** Set by OK, until the reader closes the note that says to paste. */
let copied = false;
const listeners = new Set<() => void>();

/** Puts the row in the bar, or takes it out. */
function update(): void {
    showNotice(copied || (latest.failed && latest.run !== answeredRun) ? createElement(BugRow) : null);
    listeners.forEach((listener) => listener());
}

function answered(): number {
    try {
        return Number(localStorage.getItem(ANSWERED_KEY));
    } catch {
        return 0;
    }
}

let answeredRun = answered();

/** Records a run's result; word about an older run than the newest is ignored. */
export function noteTestRun(run: number, failed: boolean): void {
    if (run < latest.run) return;

    latest = { run, failed };
    update();
}

export function answerBug(): void {
    answeredRun = latest.run;

    try {
        localStorage.setItem(ANSWERED_KEY, String(answeredRun));
    } catch {
        // Storage can be full or disabled; the bar still closes until the next load.
    }

    update();
}

/** Copies the approval, since the chat can't be opened with it filled in, and opens the chat. */
export function approveFix(): void {
    // Not awaited: the new tab has to open straight from the tap.
    navigator.clipboard?.writeText(APPROVE_TEXT).catch(() => {});
    window.open(CHAT_URL, "_blank", "noopener");
    copied = true;
    answerBug();
}

export function closeCopied(): void {
    copied = false;
    update();
}

export function subscribeToTests(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function approvalCopied(): boolean {
    return copied;
}

/** Asks GitHub how the last finished deploy run went. A cancelled run says nothing. */
export async function checkTestRuns(): Promise<void> {
    try {
        const response = await fetch(RUNS_URL);
        if (!response.ok) return;

        const { workflow_runs: runs } = (await response.json()) as {
            workflow_runs?: { id: number; conclusion: string }[];
        };

        const run = runs?.find(({ conclusion }) => conclusion === "success" || conclusion === "failure");

        if (run) {
            noteTestRun(run.id, run.conclusion === "failure");
        }
    } catch {
        // Offline, or GitHub can't be reached.
    }
}
