import type { Tutorial } from "../tutorials";

/** What the front page shows of a tutorial. */
export type ListedTutorial = Pick<Tutorial, "id" | "title" | "description">;
