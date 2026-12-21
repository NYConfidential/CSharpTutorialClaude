import "./App.css";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { StatusMessage } from "./components/StatusMessage";
import { AssessmentPage } from "./features/assessments/AssessmentPage";
import { fetchCurriculum } from "./features/curriculum/curriculumSlice";
import { CurriculumTree } from "./features/curriculum/CurriculumTree";
import { Splitter } from "./features/layout/Splitter";
import { STACKED_QUERY, useSidebarOpen, useSidebarWidth } from "./features/layout/useSidebarWidth";
import { LessonPage } from "./features/lessons/LessonPage";
import { menuClosed } from "./features/navigation/history";
import { useNavigationHistory } from "./features/navigation/useNavigationHistory";
import { OptionsDialog } from "./features/options/OptionsDialog";
import { useApplyFontSettings } from "./features/settings/useApplyFontSettings";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";

/** When this version was built, in the reader's own time zone, to the second. */
const BUILD_TIME_TEXT = new Date(__BUILD_TIME__).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
});

function App() {
    const dispatch = useAppDispatch();
    const { data, status, error } = useAppSelector((state) => state.curriculum);
    const [sidebarWidth, setSidebarWidth] = useSidebarWidth();
    const [sidebarOpen, setSidebarOpen] = useSidebarOpen();
    const showingAssessment = useAppSelector((state) => state.curriculum.selectedAssessment !== null);
    const [optionsOpen, setOptionsOpen] = useState(false);
    const revealCount = useAppSelector((state) => state.curriculum.revealCount);
    const [seenReveal, setSeenReveal] = useState(revealCount);

    // A tap on a level badge, or Back on a phone, shows an item in the contents menu, so the menu has to be open.
    if (revealCount !== seenReveal) {
        setSeenReveal(revealCount);

        if (!sidebarOpen) {
            setSidebarOpen(true);
        }
    }

    // Back or Forward from the menu to a lesson on a phone hides the menu, as a pick does.
    const menuLeftCount = useAppSelector((state) => state.curriculum.menuLeftCount);
    const [seenMenuLeft, setSeenMenuLeft] = useState(menuLeftCount);

    if (menuLeftCount !== seenMenuLeft) {
        setSeenMenuLeft(menuLeftCount);
        setSidebarOpen(false);
    }

    useApplyFontSettings();
    useNavigationHistory();

    useEffect(() => {
        dispatch(fetchCurriculum());
    }, [dispatch]);

    function toggleSidebar() {
        const opening = !sidebarOpen;
        setSidebarOpen(opening);

        if (!opening) {
            menuClosed();
        }

        // On phones the menu sits above the lesson, so bring it into view at the current item.
        if (opening && window.matchMedia(STACKED_QUERY).matches) {
            requestAnimationFrame(() => {
                const row = document.querySelector(".app-sidebar .tree-row.selected");
                if (row) {
                    row.scrollIntoView({ block: "center" });
                } else {
                    window.scrollTo({ top: 0 });
                }
            });
        }
    }

    // On phones the page title takes the reader back to the top of the page, with the contents menu open.
    function goToTop() {
        setSidebarOpen(true);

        if (window.matchMedia(STACKED_QUERY).matches) {
            window.scrollTo({ top: 0 });
        }
    }

    // On phones a pick hides the menu, so the lesson starts right under the header.
    function onPick() {
        if (window.matchMedia(STACKED_QUERY).matches) {
            if (document.activeElement?.closest(".app-sidebar")) {
                document.querySelector<HTMLElement>(".sidebar-toggle")?.focus({ preventScroll: true });
            }
            setSidebarOpen(false);
        }
    }

    return (
        <div className="app">
            <header className="app-header">
                <button
                    type="button"
                    className="sidebar-toggle"
                    aria-controls="app-sidebar"
                    aria-expanded={sidebarOpen}
                    aria-label="Contents menu"
                    title={sidebarOpen ? "Hide the contents menu" : "Show the contents menu"}
                    onClick={toggleSidebar}
                >
                    <span className="sidebar-toggle-icon" aria-hidden="true" />
                </button>
                <div className="app-brand">
                    <h1>
                        <button
                            type="button"
                            className="app-title"
                            title="Back to the top, with the contents menu"
                            onClick={goToTop}
                        >
                            {data?.title ?? "C# Tutorial"}
                        </button>
                    </h1>
                    <p className="app-version">
                        {__APP_VERSION__} · <time dateTime={__BUILD_TIME__}>{BUILD_TIME_TEXT}</time>
                    </p>
                </div>
                <nav className="app-header-links" aria-label="App">
                    <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => setOptionsOpen(true)}>
                        Options
                    </button>
                </nav>
            </header>
            <OptionsDialog open={optionsOpen} onClose={() => setOptionsOpen(false)} />
            <div className="app-body" style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
                <aside className="app-sidebar" id="app-sidebar" hidden={!sidebarOpen}>
                    {status === "failed" && <StatusMessage tone="error">{error}</StatusMessage>}
                    {status === "loading" && <StatusMessage>Loading curriculum…</StatusMessage>}
                    {data && <CurriculumTree modules={data.modules} onPick={onPick} />}
                </aside>
                {sidebarOpen && <Splitter width={sidebarWidth} onResize={setSidebarWidth} controls="app-sidebar" />}
                <main className="app-main">{showingAssessment ? <AssessmentPage /> : <LessonPage />}</main>
            </div>
        </div>
    );
}

export default App;
