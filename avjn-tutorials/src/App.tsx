import "./App.css";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { tutorial, tutorialUrl } from "./app/tutorials";
import { AppVersion } from "./components/AppVersion";
import { StatusMessage } from "./components/StatusMessage";
import { Tag } from "./components/Tag";
import { UpdateBar } from "./components/UpdateBar";
import { AssessmentPage } from "./features/assessments/AssessmentPage";
import { CurriculumTree } from "./features/curriculum/CurriculumTree";
import { useCurriculum } from "./features/curriculum/useCurriculum";
import { STACKED_QUERY, useSidebarOpen, useSidebarWidth } from "./features/layout/useSidebarWidth";
import { LessonPage } from "./features/lessons/LessonPage";
import { menuClosed, menuOpening } from "./features/navigation/history";
import { useNavigationHistory } from "./features/navigation/useNavigationHistory";
import { OptionsButton } from "./features/options/OptionsButton";
import { RefBack } from "./features/refs/RefBack";
import { SEARCH_INPUT_ID } from "./features/search/SearchPanel";
import { searchClosed, searchOpened } from "./features/search/searchSlice";
import { useApplyFontSettings } from "./features/settings/useApplyFontSettings";
import type { CSSProperties } from "react";
import { lazy, Suspense, useState } from "react";
import { flushSync } from "react-dom";

// Loaded apart from the first screen's script, which is at its limit.
const Splitter = lazy(async () => ({ default: (await import("./features/layout/Splitter")).Splitter }));

function App() {
    const dispatch = useAppDispatch();
    const { data, status, error, loadingText, sourceNote } = useCurriculum();
    const [sidebarWidth, setSidebarWidth] = useSidebarWidth();
    const [sidebarOpen, setSidebarOpen] = useSidebarOpen();
    const showingAssessment = useAppSelector((state) => state.curriculum.selectedAssessment !== null);
    const searchOpen = useAppSelector((state) => state.search.open);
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

    function toggleSidebar() {
        const opening = !sidebarOpen;

        if (opening) {
            menuOpening();
        }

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

    // Opens the search above the contents menu and gives its box the keyboard; a second press, with the box in view,
    // closes it.
    function toggleSearch() {
        const box = document.getElementById(SEARCH_INPUT_ID);
        const rect = box?.getBoundingClientRect();

        if (searchOpen && sidebarOpen && rect && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
            dispatch(searchClosed());
            return;
        }

        if (!sidebarOpen) {
            menuOpening();
        }

        // Rendered at once: phones show the keyboard only for a focus made during the tap.
        flushSync(() => {
            setSidebarOpen(true);
            dispatch(searchOpened());
        });

        const input = document.getElementById(SEARCH_INPUT_ID);

        if (window.matchMedia(STACKED_QUERY).matches) {
            document.querySelector(".app-sidebar")?.scrollIntoView({ block: "start" });
        }

        input?.focus({ preventScroll: true });
    }

    // On phones the page title takes the reader back to the top of the page, with the contents menu open.
    function goToTop() {
        menuOpening();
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
        <Tag name="App">
            <div className="app">
                <UpdateBar />
                <Tag name="Header">
                    <header className="app-header">
                        <Tag name="SidebarToggle">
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
                        </Tag>
                        <div className="app-brand">
                            <h1>
                                <Tag name="TitleButton">
                                    <button
                                        type="button"
                                        className="app-title"
                                        title="Back to the top, with the contents menu"
                                        onClick={goToTop}
                                    >
                                        {tutorial.title}
                                    </button>
                                </Tag>
                            </h1>
                            <AppVersion />
                        </div>
                        <nav className="app-header-links" aria-label="App">
                            <Tag name="HomeLink">
                                <a className="link-button" href={tutorialUrl(null)}>
                                    Home
                                </a>
                            </Tag>
                            <Tag name="SearchButton">
                                <button
                                    type="button"
                                    className="link-button"
                                    aria-expanded={searchOpen && sidebarOpen}
                                    onClick={toggleSearch}
                                >
                                    Search
                                </button>
                            </Tag>
                            <OptionsButton />
                        </nav>
                    </header>
                </Tag>
                <div
                    className={`app-body${!data && status !== "failed" ? " loading" : ""}`}
                    style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}
                >
                    <Tag name="Sidebar">
                        <aside className="app-sidebar" id="app-sidebar" hidden={!sidebarOpen}>
                            {status === "failed" && <StatusMessage tone="error">{error}</StatusMessage>}
                            {status === "loading" && <StatusMessage>{loadingText}</StatusMessage>}
                            {sourceNote && (
                                <div className="source-note">
                                    <StatusMessage tone={sourceNote.tone}>{sourceNote.text}</StatusMessage>
                                </div>
                            )}
                            {data && <CurriculumTree modules={data.modules} onPick={onPick} />}
                        </aside>
                    </Tag>
                    {sidebarOpen && (
                        <Suspense>
                            <Splitter width={sidebarWidth} onResize={setSidebarWidth} controls="app-sidebar" />
                        </Suspense>
                    )}
                    <Tag name="Main">
                        <main className="app-main">
                            {showingAssessment ? <AssessmentPage /> : <LessonPage onPick={onPick} />}
                        </main>
                    </Tag>
                </div>
                <RefBack />
            </div>
        </Tag>
    );
}

export default App;
