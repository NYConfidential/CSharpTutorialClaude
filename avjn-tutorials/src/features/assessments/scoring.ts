import type { AssessmentQuestion } from "../../types/assessment";
import type { QuizScore } from "../progress/progressSlice";

/** Right only when the reader picked exactly the right options, no more and no fewer. */
export function isAnsweredCorrectly(question: AssessmentQuestion, chosen: number[] | undefined): boolean {
    if (!chosen || chosen.length !== question.correct.length) {
        return false;
    }

    return question.correct.every((index) => chosen.includes(index));
}

export function percent(score: QuizScore): number {
    return score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
}

/** "7 of 9 (78%)". */
export function formatScore(score: QuizScore): string {
    return `${score.correct} of ${score.total} (${percent(score)}%)`;
}
