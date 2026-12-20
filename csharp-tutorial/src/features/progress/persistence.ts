import { initialProgressState, type ProgressState } from "./progressSlice";

const STORAGE_KEY = "csharp-tutorial:progress:v1";

export function loadProgress(): ProgressState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return initialProgressState;
        }

        const parsed = JSON.parse(raw) as Partial<ProgressState>;

        // Fields added after v1 shipped are filled in, so older saves keep working.
        return {
            completed: parsed.completed ?? {},
            quizBest: parsed.quizBest ?? {},
            interviewRatings: parsed.interviewRatings ?? {},
        };
    } catch {
        return initialProgressState;
    }
}

export function saveProgress(progress: ProgressState): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
        // Storage can be full or disabled (private mode); progress then lasts only for this session.
    }
}
