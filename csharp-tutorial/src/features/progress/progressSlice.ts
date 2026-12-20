import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A quiz's best attempt so far. */
export interface QuizScore {
    correct: number;
    total: number;
}

/** How the reader rated their own answer to an interview question. */
export type InterviewRating = "known" | "review";

export interface ProgressState {
    /** IDs of finished subsections. A map rather than an array so lookups are cheap and it serialises cleanly. */
    completed: Record<string, true>;
    /** Best score per quiz ID. */
    quizBest: Record<string, QuizScore>;
    /** Self-rating per interview question ID. */
    interviewRatings: Record<string, InterviewRating>;
}

export const initialProgressState: ProgressState = {
    completed: {},
    quizBest: {},
    interviewRatings: {},
};

function ratio(score: QuizScore): number {
    return score.total > 0 ? score.correct / score.total : 0;
}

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
        /** A finished attempt; it is kept only if it beats the best so far. */
        quizAttempted(state, action: PayloadAction<{ quizId: string; score: QuizScore }>) {
            const { quizId, score } = action.payload;
            const best = state.quizBest[quizId];

            if (!best || ratio(score) > ratio(best) || best.total !== score.total) {
                state.quizBest[quizId] = score;
            }
        },
        /** Sets a rating, or clears it when the reader picks the rating it already has. */
        interviewRated(state, action: PayloadAction<{ questionId: string; rating: InterviewRating }>) {
            const { questionId, rating } = action.payload;

            if (state.interviewRatings[questionId] === rating) {
                delete state.interviewRatings[questionId];
            } else {
                state.interviewRatings[questionId] = rating;
            }
        },
        progressReset() {
            return initialProgressState;
        },
    },
});

export const { completionToggled, quizAttempted, interviewRated, progressReset } = progressSlice.actions;
export default progressSlice.reducer;
