/** The read-only windows that the Application tab's buttons open. */
export type Viewer = "instructions" | "history";

export const VIEWER_TITLES: Record<Viewer, string> = { instructions: "Instructions", history: "Update history" };
