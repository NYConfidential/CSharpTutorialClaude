import "./index.css";
import "./forms.css";
import App from "./App.tsx";
import { store } from "./app/store";
import { onFrontPage, tutorial } from "./app/tutorials";
import { watchForUpdate } from "./app/updateCheck";
import { HomePage } from "./features/home/HomePage";
import { applyTheme } from "./features/settings/theme";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";

document.title = onFrontPage ? "AVJN Tutorials" : tutorial.title;
// Test deploy 3, 25 Dec 2026: a change nobody sees, to make open pages show "Update pending".
watchForUpdate();
// TEMPORARY: records freezes for Options > Freeze log. Loaded apart from the first screen.
void import("./features/freezeLog/recorder").then((log) => log.startFreezeLog());
// Before the first render, so a chosen theme doesn't show the other one first.
applyTheme(store.getState().fontSettings.current.theme)();

// After a new deploy, a part of the app that was not loaded yet is gone from the server: load the new version instead.
// Once only, so that a device that is offline isn't reloaded over and over.
window.addEventListener("vite:preloadError", () => {
    if (!sessionStorage.getItem("tutorial:reloaded")) {
        sessionStorage.setItem("tutorial:reloaded", "1");
        window.location.reload();
    }
});

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <Provider store={store}>{onFrontPage ? <HomePage /> : <App />}</Provider>
    </StrictMode>,
);
