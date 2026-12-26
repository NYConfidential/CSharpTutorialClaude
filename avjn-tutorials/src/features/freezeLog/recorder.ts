/** TEMPORARY (see log.ts). Tells the freeze log's worker what the page is doing. */
import { STEP_MARK } from "../navigation/steps";
import type { Message } from "./freezeWorker";

const BEAT_MS = 500;
/** A single piece of work this long is noted even though it is too short to count as a freeze. */
const SLOW_MS = 500;

const page = () => window.location.hash || window.location.pathname;

/** What was tapped, by its component tag and the start of its words. */
function describe(target: EventTarget | null): string {
    if (!(target instanceof Element)) {
        return "something";
    }

    const part = target.closest("[data-component]")?.getAttribute("data-component")?.split(".").slice(-2).join(".");
    const control = target.closest("button, a, summary, [role=treeitem] > .tree-row") ?? target;
    const words = control.textContent?.trim().replace(/\s+/g, " ").slice(0, 40);
    return `${part ?? target.tagName.toLowerCase()} "${words ?? ""}"`;
}

export function startFreezeLog(): void {
    if (typeof Worker === "undefined" || typeof indexedDB === "undefined") {
        return;
    }

    const worker = new Worker(new URL("./freezeWorker.ts", import.meta.url), { type: "module" });
    const send = (message: Message) => worker.postMessage(message);
    const standalone = window.matchMedia("(display-mode: standalone)").matches ? "installed app" : "browser";

    send({
        type: "start",
        device: `Version ${__APP_VERSION__}, ${standalone}, ${window.innerWidth}x${window.innerHeight}, ${navigator.userAgent}${standalone === "installed app" ? ", own Back list" : ""}`,
    });
    send({ type: "visible", visible: !document.hidden });

    window.setInterval(() => {
        send({ type: "beat", beat: "code", page: page() });
        window.requestAnimationFrame(() => send({ type: "beat", beat: "screen", page: page() }));
    }, BEAT_MS);

    // In the capture phase, so the tap is on record before whatever it starts can freeze the page.
    window.addEventListener("click", (e) => send({ type: "tap", text: `${page()} tap ${describe(e.target)}` }), true);
    window.addEventListener("popstate", () => {
        // Not the installed app's own step forward again after a Back.
        if ((window.history.state as Record<string, unknown> | null)?.[STEP_MARK] !== "top") {
            send({ type: "tap", text: `Back or Forward to ${page()}` });
        }
    });
    document.addEventListener("visibilitychange", () => send({ type: "visible", visible: !document.hidden }));
    window.addEventListener("error", (e) => send({ type: "problem", text: `Error on ${page()}: ${e.message}` }));
    window.addEventListener("unhandledrejection", (e) =>
        send({ type: "problem", text: `Error on ${page()}: ${String(e.reason)}` }),
    );

    if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
        new PerformanceObserver((list) => {
            for (const task of list.getEntries()) {
                if (task.duration >= SLOW_MS) {
                    send({ type: "problem", text: `Slow on ${page()}: busy for ${Math.round(task.duration)}ms` });
                }
            }
        }).observe({ type: "longtask" });
    }
}
