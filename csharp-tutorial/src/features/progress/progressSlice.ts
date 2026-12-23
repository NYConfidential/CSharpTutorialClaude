import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A quiz's best attempt so far. */
export interface QuizScore {
    correct: number;
    total: number;
}

/** How the reader rated their own answer to an interview question. */
export type InterviewRating = "known" | "review";

/** The Show box as the reader last left it on one example or exercise, and the setting's revision at that time. */
export interface ShowChoice {
    show: boolean;
    revision: number;
}

export interface ProgressState {
    /** Own Show choice per box: an example's anchor ID, or for an exercise its subsection ID. */
    showChoices: Record<string, ShowChoice>;
    /** Best score per quiz ID. */
    quizBest: Record<string, QuizScore>;
    /** Self-rating per interview question ID. */
    interviewRatings: Record<string, InterviewRating>;
}

export const initialProgressState: ProgressState = {
    quizBest: {},
    interviewRatings: {},
    showChoices: {},
};

function ratio(score: QuizScore): number {
    return score.total > 0 ? score.correct / score.total : 0;
}

const progressSlice = createSlice({
    name: "progress",
    initialState: initialProgressState,
    reducers: {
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
        boxShown(state, action: PayloadAction<{ id: string } & ShowChoice>) {
            const { id, show, revision } = action.payload;
            state.showChoices[id] = { show, revision };
        },
        progressReset() {
            return initialProgressState;
        },
    },
});

export const { quizAttempted, interviewRated, boxShown, progressReset } = progressSlice.actions;
export default progressSlice.reducer;
