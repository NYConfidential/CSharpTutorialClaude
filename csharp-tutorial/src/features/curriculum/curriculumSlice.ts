import { fetchJson, type LoadStatus } from "../../app/content";
import type { RootState } from "../../app/store";
import type { Curriculum, CurriculumLesson, CurriculumModule } from "../../types/curriculum";
import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface CurriculumState {
    data: Curriculum | null;
    status: LoadStatus;
    error: string | null;
    selectedLessonId: string | null;
    /** The lesson, topic or section picked in the contents menu; the lesson page scrolls to it. */
    selectedNodeId: string | null;
    /** Goes up on every pick, so picking the same item again scrolls to it again. */
    navigationCount: number;
    /** The lesson, topic, section or subsection the reader has scrolled to; the menu highlights it. */
    activeNodeId: string | null;
}

const initialState: CurriculumState = {
    data: null,
    status: "idle",
    error: null,
    selectedLessonId: null,
    selectedNodeId: null,
    navigationCount: 0,
    activeNodeId: null,
};

export const fetchCurriculum = createAsyncThunk("curriculum/fetch", () => fetchJson<Curriculum>("curriculum.json"), {
    condition: (_arg, { getState }) => (getState() as RootState).curriculum.status === "idle",
});

const curriculumSlice = createSlice({
    name: "curriculum",
    initialState,
    reducers: {
        lessonSelected(state, action: PayloadAction<string>) {
            state.selectedLessonId = action.payload;
            state.selectedNodeId = action.payload;
            state.activeNodeId = action.payload;
            state.navigationCount += 1;
        },
        /** Picks a lesson, topic or section by its dotted ID, e.g. "13.5.2.1", and opens its lesson. */
        nodeSelected(state, action: PayloadAction<string>) {
            state.selectedLessonId = action.payload.split(".").slice(0, 2).join(".");
            state.selectedNodeId = action.payload;
            state.activeNodeId = action.payload;
            state.navigationCount += 1;
        },
        /**
         * Opens a deep link to one element of a lesson page, such as a code example ("13.5.2.1.1-example-2"), and
         * scrolls to it. The contents menu highlights the node that holds it.
         */
        anchorSelected(state, action: PayloadAction<{ anchorId: string; nodeId: string }>) {
            const { anchorId, nodeId } = action.payload;
            state.selectedLessonId = nodeId.split(".").slice(0, 2).join(".");
            state.selectedNodeId = anchorId;
            state.activeNodeId = nodeId;
            state.navigationCount += 1;
        },
        /** The reader scrolled the lesson to this node. Unlike a pick, it doesn't scroll the lesson. */
        nodeInView(state, action: PayloadAction<string>) {
            state.activeNodeId = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCurriculum.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchCurriculum.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.data = action.payload;
            })
            .addCase(fetchCurriculum.rejected, (state, action) => {
                state.status = "failed";
                state.error = action.error.message ?? "Could not load the curriculum";
            });
    },
});

export const { lessonSelected, nodeSelected, anchorSelected, nodeInView } = curriculumSlice.actions;
export default curriculumSlice.reducer;

export interface SelectedLesson {
    module: CurriculumModule;
    lesson: CurriculumLesson;
}

export function selectSelectedLesson(state: RootState): SelectedLesson | null {
    const { data, selectedLessonId } = state.curriculum;

    if (!data || !selectedLessonId) {
        return null;
    }

    for (const module of data.modules) {
        const lesson = module.lessons.find((l) => l.id === selectedLessonId);

        if (lesson) {
            return { module, lesson };
        }
    }

    return null;
}
