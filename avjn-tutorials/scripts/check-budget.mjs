/**
 * The phone speed budget: what a phone has to download and run before it shows the first screen, measured from the
 * build in dist/. Sizes are gzipped, as the server sends them. Run it after a build.
 *
 * When a change goes over, load the new part when it is first used (see OptionsButton.tsx) rather than raising a limit.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = join(import.meta.dirname, "..", "dist");

/** Limits in kB, a few percent above what the app took when they were set. Keeping component names added 13 kB of js. */
const LIMITS = { js: 158, css: 22, html: 1 };

function gzippedKb(file) {
    return gzipSync(readFileSync(join(DIST, file))).length / 1000;
}

const html = readFileSync(join(DIST, "index.html"), "utf8");
// Only what index.html names is loaded up front; anything imported later is a chunk of its own.
const linked = [...html.matchAll(/(?:src|href)="\/?(assets\/[^"]+\.(?:js|css))"/g)].map((match) => match[1]);

const sizes = { js: 0, css: 0, html: gzippedKb("index.html") };

for (const file of linked) {
    sizes[file.endsWith(".js") ? "js" : "css"] += gzippedKb(file);
}

let failed = sizes.js === 0 || sizes.css === 0;

if (failed) {
    console.error("check-budget: index.html names no script or no style sheet, so nothing was measured.");
}

for (const [kind, limit] of Object.entries(LIMITS)) {
    const over = sizes[kind] > limit;
    failed ||= over;
    console.log(`${over ? "OVER" : "ok  "} first-screen ${kind}: ${sizes[kind].toFixed(1)} kB of ${limit} kB`);
}

process.exit(failed ? 1 : 0);
