import { fetchJson, type LoadStatus } from "../../app/content";
import type { RootState } from "../../app/store";
import type { InterviewFile, QuizFile } from "../../types/assessment";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export type AssessmentData = QuizFile | InterviewFile;

export interface AssessmentEntry {
    status: LoadStatus;
    error: string | null;
    data: AssessmentData | null;
}

interface AssessmentsState {
    /** Quiz and interview files, fetched on demand and keyed by their path under /content/. */
    byFile: Record<string, AssessmentEntry>;
}

const initialState: AssessmentsState = {
    byFile: {},
};

export const fetchAssessmentFile = createAsyncThunk("assessments/fetch", (file: string) => fetchJson<AssessmentData>(file), {
    condition: (file, { getState }) => {
        const entry = (getState() as RootState).assessments.byFile[file];

        return !entry || entry.status === "failed";
    },
});

const assessmentsSlice = createSlice({
    name: "assessments",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchAssessmentFile.pending, (state, action) => {
                state.byFile[action.meta.arg] = { status: "loading", error: null, data: null };
            })
            .addCase(fetchAssessmentFile.fulfilled, (state, action) => {
                state.byFile[action.meta.arg] = { status: "succeeded", error: null, data: action.payload };
            })
            .addCase(fetchAssessmentFile.rejected, (state, action) => {
                state.byFile[action.meta.arg] = {
                    status: "failed",
                    error: action.error.message ?? `Could not load ${action.meta.arg}`,
                    data: null,
                };
            });
    },
});

export default assessmentsSlice.reducer;
