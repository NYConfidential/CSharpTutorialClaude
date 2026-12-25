import { tutorial } from "../../app/tutorials";
import { initialProgressState, type ProgressState } from "./progressSlice";

/** Each tutorial keeps its own: two tutorials number their quizzes the same way. */
const STORAGE_KEY = `${tutorial.id}-tutorial:progress:v1`;

export function loadProgress(): ProgressState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return initialProgressState;
        }

        const parsed = JSON.parse(raw) as Partial<ProgressState>;

        // Fields added after v1 shipped are filled in, so older saves keep working.
        return {
            quizBest: parsed.quizBest ?? {},
            interviewRatings: parsed.interviewRatings ?? {},
            // Exercises were the first to have a Show box, and their choices were saved under their own name.
            showChoices:
                parsed.showChoices ?? (parsed as { exerciseChoices?: ProgressState["showChoices"] }).exerciseChoices ?? {},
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
