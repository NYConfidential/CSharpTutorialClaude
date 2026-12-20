import { fetchJson, type LoadStatus } from "../../app/content";
import type { RootState } from "../../app/store";
import { type AssessmentKind, assessmentNodeId } from "../../types/assessment";
import type { Curriculum, CurriculumLesson, CurriculumModule } from "../../types/curriculum";
import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";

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
    /** The module's Quizzes or Interview Questions page, when one is open instead of a lesson. */
    selectedAssessment: { moduleId: string; kind: AssessmentKind } | null;
}

const initialState: CurriculumState = {
    data: null,
    status: "idle",
    error: null,
    selectedLessonId: null,
    selectedNodeId: null,
    navigationCount: 0,
    activeNodeId: null,
    selectedAssessment: null,
};

export const fetchCurriculum = createAsyncThunk("curriculum/fetch", () => fetchJson<Curriculum>("curriculum.json"), {
    condition: (_arg, { getState }) => (getState() as RootState).curriculum.status === "idle",
});

const curriculumSlice = createSlice({
    name: "curriculum",
    initialState,
    reducers: {
        lessonSelected(state, action: PayloadAction<string>) {
            state.selectedAssessment = null;
            state.selectedLessonId = action.payload;
            state.selectedNodeId = action.payload;
            state.activeNodeId = action.payload;
            state.navigationCount += 1;
        },
        /** Picks a lesson, topic or section by its dotted ID, e.g. "13.5.2.1", and opens its lesson. */
        nodeSelected(state, action: PayloadAction<string>) {
            state.selectedAssessment = null;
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
            state.selectedAssessment = null;
            state.selectedLessonId = nodeId.split(".").slice(0, 2).join(".");
            state.selectedNodeId = anchorId;
            state.activeNodeId = nodeId;
            state.navigationCount += 1;
        },
        /** Opens a module's Quizzes or Interview Questions page. The open lesson is remembered but not shown. */
        assessmentSelected(state, action: PayloadAction<{ moduleId: string; kind: AssessmentKind }>) {
            const id = assessmentNodeId(action.payload.moduleId, action.payload.kind);
            state.selectedAssessment = action.payload;
            state.selectedNodeId = id;
            state.activeNodeId = id;
            state.navigationCount += 1;
        },
        /**
         * Opens a deep link to one question on a module's Quizzes or Interview Questions page, such as "13-quiz-2-q4"
         * or "13-iq-4". The page opens the quiz that holds it and scrolls to it.
         */
        assessmentAnchorSelected(state, action: PayloadAction<{ moduleId: string; kind: AssessmentKind; anchorId: string }>) {
            const { moduleId, kind, anchorId } = action.payload;
            const id = assessmentNodeId(moduleId, kind);
            state.selectedAssessment = { moduleId, kind };
            state.selectedNodeId = anchorId;
            state.activeNodeId = id;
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

export const { lessonSelected, nodeSelected, anchorSelected, assessmentAnchorSelected, nodeInView, assessmentSelected } =
    curriculumSlice.actions;
export default curriculumSlice.reducer;

export interface SelectedLesson {
    module: CurriculumModule;
    lesson: CurriculumLesson;
}

// Memoized, so components that read the pick don't re-render, and effects that depend on it don't re-run, on every
// unrelated state change.
export const selectSelectedLesson = createSelector(
    [(state: RootState) => state.curriculum.data, (state: RootState) => state.curriculum.selectedLessonId],
    (data, selectedLessonId): SelectedLesson | null => {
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
    },
);

export const selectSelectedAssessmentModule = createSelector(
    [(state: RootState) => state.curriculum.data, (state: RootState) => state.curriculum.selectedAssessment],
    (data, selectedAssessment): { module: CurriculumModule; kind: AssessmentKind } | null => {
        const module = selectedAssessment && data?.modules.find((m) => m.id === selectedAssessment.moduleId);

        return module && selectedAssessment ? { module, kind: selectedAssessment.kind } : null;
    },
);
