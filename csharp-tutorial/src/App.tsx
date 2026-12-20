import "./App.css";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { StatusMessage } from "./components/StatusMessage";
import { fetchCurriculum } from "./features/curriculum/curriculumSlice";
import { CurriculumTree } from "./features/curriculum/CurriculumTree";
import { LessonPage } from "./features/lessons/LessonPage";
import { useEffect } from "react";

function App() {
    const dispatch = useAppDispatch();
    const { data, status, error } = useAppSelector((state) => state.curriculum);

    useEffect(() => {
        dispatch(fetchCurriculum());
    }, [dispatch]);

    return (
        <div className="app">
            <header className="app-header">
                <h1>{data?.title ?? "C# Tutorial"}</h1>
            </header>
            <div className="app-body">
                <aside className="app-sidebar">
                    {status === "failed" && <StatusMessage tone="error">{error}</StatusMessage>}
                    {status === "loading" && <StatusMessage>Loading curriculum…</StatusMessage>}
                    {data && <CurriculumTree modules={data.modules} />}
                </aside>
                <main className="app-main">
                    <LessonPage />
                </main>
            </div>
        </div>
    );
}

export default App;
