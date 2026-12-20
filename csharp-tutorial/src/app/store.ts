import curriculumReducer from "../features/curriculum/curriculumSlice";
import lessonsReducer from "../features/lessons/lessonsSlice";
import { loadProgress, saveProgress } from "../features/progress/persistence";
import progressReducer from "../features/progress/progressSlice";
import quizReducer from "../features/quiz/quizSlice";
import { configureStore } from "@reduxjs/toolkit";

export const store = configureStore({
    reducer: {
        curriculum: curriculumReducer,
        lessons: lessonsReducer,
        quiz: quizReducer,
        progress: progressReducer,
    },
    preloadedState: {
        progress: loadProgress(),
    },
});

let lastProgress = store.getState().progress;

store.subscribe(() => {
    const { progress } = store.getState();

    if (progress !== lastProgress) {
        lastProgress = progress;
        saveProgress(progress);
    }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
