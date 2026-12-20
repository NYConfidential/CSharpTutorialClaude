import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface QuizState {
    /** Chosen option index, keyed by question ID. */
    answers: Record<string, number>;
}

const initialState: QuizState = {
    answers: {},
};

const quizSlice = createSlice({
    name: "quiz",
    initialState,
    reducers: {
        answerSelected(state, action: PayloadAction<{ questionId: string; optionIndex: number }>) {
            state.answers[action.payload.questionId] = action.payload.optionIndex;
        },
        answerCleared(state, action: PayloadAction<string>) {
            delete state.answers[action.payload];
        },
    },
});

export const { answerSelected, answerCleared } = quizSlice.actions;
export default quizSlice.reducer;
