import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface ProgressState {
    /** IDs of finished subsections. A map rather than an array so lookups are cheap and it serialises cleanly. */
    completed: Record<string, true>;
}

export const initialProgressState: ProgressState = {
    completed: {},
};

const progressSlice = createSlice({
    name: "progress",
    initialState: initialProgressState,
    reducers: {
        completionToggled(state, action: PayloadAction<string>) {
            if (state.completed[action.payload]) {
                delete state.completed[action.payload];
            } else {
                state.completed[action.payload] = true;
            }
        },
        progressReset() {
            return initialProgressState;
        },
    },
});

export const { completionToggled, progressReset } = progressSlice.actions;
export default progressSlice.reducer;
