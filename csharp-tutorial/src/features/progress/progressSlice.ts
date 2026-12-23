import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A quiz's best attempt so far. */
export interface QuizScore {
    correct: number;
    total: number;
}

/** How the reader rated their own answer to an interview question. */
export type InterviewRating = "known" | "review";

/** The Show box as the reader last left it on one exercise, and the setting's revision at that time. */
export interface ExerciseChoice {
    show: boolean;
    revision: number;
}

export interface ProgressState {
    /** Own Show choice per subsection ID. */
    exerciseChoices: Record<string, ExerciseChoice>;
    /** Best score per quiz ID. */
    quizBest: Record<string, QuizScore>;
    /** Self-rating per interview question ID. */
    interviewRatings: Record<string, InterviewRating>;
}

export const initialProgressState: ProgressState = {
    quizBest: {},
    interviewRatings: {},
    exerciseChoices: {},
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
        exerciseShown(state, action: PayloadAction<{ id: string } & ExerciseChoice>) {
            const { id, show, revision } = action.payload;
            state.exerciseChoices[id] = { show, revision };
        },
        progressReset() {
            return initialProgressState;
        },
    },
});

export const { quizAttempted, interviewRated, exerciseShown, progressReset } = progressSlice.actions;
export default progressSlice.reducer;
