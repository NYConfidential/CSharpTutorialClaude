import { execSync } from "node:child_process";

const branch = execSync("git branch --show-current").toString().trim();

if (branch !== "dev") {
    console.error(`✖ You are on "${branch}", not "dev". Run: npm run git:dev`);
    process.exit(1);
}
console.log("✔ On dev branch");
