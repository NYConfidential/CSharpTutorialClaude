// Unit tests only. Kept apart from vite.config.ts, so tests don't run its build plugins (which write files) and nothing
// here reaches the built site.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [react()],
    define: {
        __APP_VERSION__: JSON.stringify("test"),
        __BUILD_TIME__: JSON.stringify("2026-01-01T00:00:00Z"),
    },
    test: {
        environment: "jsdom",
        include: ["tests/unit/**/*.test.{ts,tsx}"],
        setupFiles: ["tests/unit/setup.ts"],
        restoreMocks: true,
    },
});
