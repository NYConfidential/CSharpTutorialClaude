import { apiChosen } from "../../app/data/source";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { fetchCurriculum } from "./curriculumSlice";
import type { CurriculumSource } from "./loadCurriculum";
import { useEffect } from "react";

interface SourceNote {
    tone: "info" | "error";
    text: string;
}

/** What the menu says about where it came from; nothing in the usual case, the files. */
const SOURCE_NOTES: Record<CurriculumSource, SourceNote | null> = {
    files: null,
    api: { tone: "info", text: "Modules from the database." },
    "api-failed": { tone: "error", text: "The API didn't answer, so the modules are from the files." },
};

/** The open tutorial's modules, loading them the first time. */
export function useCurriculum() {
    const dispatch = useAppDispatch();
    const { data, source, status, error } = useAppSelector((state) => state.curriculum);

    useEffect(() => {
        dispatch(fetchCurriculum());
    }, [dispatch]);

    const loadingText = apiChosen()
        ? "Asking the API for the modules. The first time can take a minute or two."
        : "Loading curriculum…";

    return { data, status, error, loadingText, sourceNote: data ? SOURCE_NOTES[source] : null };
}
