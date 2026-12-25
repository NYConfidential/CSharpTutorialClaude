import { execSync } from "node:child_process";

const changes = execSync("git status --porcelain").toString().trim();

if (changes) {
    console.error("✖ STOPPED BY GUARD: you have uncommitted changes.");
    console.error(changes);
    console.error("Commit them first with: npm run git:all:out");
    process.exit(1);
}
console.log("✔ Guard passed: no uncommitted changes");
