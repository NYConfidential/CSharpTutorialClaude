import "./App.css";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { StatusMessage } from "./components/StatusMessage";
import { fetchCurriculum } from "./features/curriculum/curriculumSlice";
import { CurriculumTree } from "./features/curriculum/CurriculumTree";
import { Splitter } from "./features/layout/Splitter";
import { useSidebarWidth } from "./features/layout/useSidebarWidth";
import { LessonPage } from "./features/lessons/LessonPage";
import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

function App() {
    const dispatch = useAppDispatch();
    const { data, status, error, selectedLessonId } = useAppSelector((state) => state.curriculum);
    const mainRef = useRef<HTMLElement>(null);
    const [sidebarWidth, setSidebarWidth] = useSidebarWidth();

    useEffect(() => {
        dispatch(fetchCurriculum());
    }, [dispatch]);

    // The lesson pane keeps its own scroll position, so start each new lesson at the top.
    useEffect(() => {
        mainRef.current?.scrollTo({ top: 0 });
    }, [selectedLessonId]);

    return (
        <div className="app">
            <header className="app-header">
                <h1>{data?.title ?? "C# Tutorial"}</h1>
            </header>
            <div className="app-body" style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
                <aside className="app-sidebar" id="app-sidebar">
                    {status === "failed" && <StatusMessage tone="error">{error}</StatusMessage>}
                    {status === "loading" && <StatusMessage>Loading curriculum…</StatusMessage>}
                    {data && <CurriculumTree modules={data.modules} />}
                </aside>
                <Splitter width={sidebarWidth} onResize={setSidebarWidth} controls="app-sidebar" />
                <main className="app-main" ref={mainRef}>
                    <LessonPage />
                </main>
            </div>
        </div>
    );
}

export default App;
