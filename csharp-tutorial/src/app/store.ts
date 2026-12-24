import assessmentsReducer from "../features/assessments/assessmentsSlice";
import curriculumReducer from "../features/curriculum/curriculumSlice";
import lessonsReducer from "../features/lessons/lessonsSlice";
import { historyMiddleware } from "../features/navigation/history";
import { loadProgress, saveProgress } from "../features/progress/persistence";
import progressReducer from "../features/progress/progressSlice";
import quizReducer from "../features/quiz/quizSlice";
import searchReducer from "../features/search/searchSlice";
import fontSettingsReducer from "../features/settings/fontSettingsSlice";
import { loadFontSettings, saveFontSettings } from "../features/settings/persistence";
import { configureStore } from "@reduxjs/toolkit";

export const store = configureStore({
    reducer: {
        curriculum: curriculumReducer,
        lessons: lessonsReducer,
        assessments: assessmentsReducer,
        quiz: quizReducer,
        search: searchReducer,
        progress: progressReducer,
        fontSettings: fontSettingsReducer,
    },
    preloadedState: {
        progress: loadProgress(),
        fontSettings: loadFontSettings(),
    },
    middleware: (getDefault) => getDefault().concat(historyMiddleware),
});

let lastProgress = store.getState().progress;
let lastFontSettings = store.getState().fontSettings;

store.subscribe(() => {
    const { progress, fontSettings } = store.getState();

    if (progress !== lastProgress) {
        lastProgress = progress;
        saveProgress(progress);
    }

    // A preview alone isn't saved: only Apply changes what is stored.
    if (fontSettings.applied !== lastFontSettings.applied || fontSettings.defaults !== lastFontSettings.defaults) {
        lastFontSettings = fontSettings;
        saveFontSettings(fontSettings);
    }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
