import { useAppSelector } from "../../app/hooks";
import { tutorial } from "../../app/tutorials";
import type { CurriculumModule } from "../../types/curriculum";

/** Whether a module's topics have their own quizzes and interview questions: its whole tutorial does, or it alone does. */
export function hasTopicPractice(module: CurriculumModule | undefined): boolean {
    return tutorial.topicPractice === true || module?.topicPractice === true;
}

/** The same, for the module that holds the item with this ID. */
export function useHasTopicPractice(id: string): boolean {
    return useAppSelector((state) => hasTopicPractice(state.curriculum.data?.modules.find((m) => m.id === id.split(".")[0])));
}
