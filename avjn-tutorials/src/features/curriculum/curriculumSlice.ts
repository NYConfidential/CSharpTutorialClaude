import type { LoadStatus } from "../../app/content";
import type { RootState } from "../../app/store";
import { type AssessmentKind, assessmentNodeId } from "../../types/assessment";
import type { Curriculum, CurriculumModule } from "../../types/curriculum";
import { parseDeepLink } from "../discuss/deepLinks";
import type { SavedScroll } from "../navigation/scrollPosition";
import { type CurriculumSource, loadCurriculum } from "./loadCurriculum";
import { listPages, type Page, pageIdOf } from "./pages";
import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface CurriculumState {
    data: Curriculum | null;
    /** Where the data came from: the files, the API, or the files because the API didn't answer. */
    source: CurriculumSource;
    status: LoadStatus;
    error: string | null;
    /** The page showing: a module's or lesson's ID for its overview, or a topic's ID. */
    selectedPageId: string | null;
    /** The lesson, topic, section or subsection picked in the contents menu; its page scrolls to it. */
    selectedNodeId: string | null;
    /** Goes up on every pick, so picking the same item again scrolls to it again. */
    navigationCount: number;
    /** The lesson, topic, section or subsection the reader has scrolled to; the menu highlights it. */
    activeNodeId: string | null;
    /** The module's Quizzes or Interview Questions page, when one is open instead of a lesson. */
    selectedAssessment: { moduleId: string; kind: AssessmentKind } | null;
    /**
     * Set when Back or Forward returns to a place: the page scrolls here instead of to the picked item's heading.
     * Every other navigation clears it.
     */
    restore: SavedScroll | null;
    /** The navigationCount at which the reader closed a topic's panel: the page stays where it is then. */
    keptAt: number | null;
    /** The section or subsection whose button opened the topic's panel: the panel marks its questions and leads back. */
    practiceFrom: string | null;
    /** The question whose section label was last tapped, so that section's button returns to it. */
    practiceSpot: string | null;
    /**
     * Goes up each time the contents menu has to show an item: the reader taps a level badge on the page, or goes Back to
     * the menu on a phone. The menu opens
     * the path to the item and scrolls to it. Unlike a pick it isn't a new place, so it adds no history entry.
     */
    revealCount: number;
    /** Goes up each time Back, Forward or a cross-reference leaves the contents menu on a phone, which hides it. */
    menuLeftCount: number;
}

const initialState: CurriculumState = {
    data: null,
    source: "files",
    status: "idle",
    error: null,
    selectedPageId: null,
    selectedNodeId: null,
    navigationCount: 0,
    activeNodeId: null,
    selectedAssessment: null,
    restore: null,
    keptAt: null,
    practiceFrom: null,
    practiceSpot: null,
    revealCount: 0,
    menuLeftCount: 0,
};

/** Shows the lesson, topic, section or page element with this dotted ID; `nodeId` is the menu node that holds it. */
function showAnchor(state: CurriculumState, anchorId: string, nodeId: string) {
    state.selectedAssessment = null;
    state.selectedPageId = pageIdOf(nodeId);
    state.selectedNodeId = anchorId;
    state.activeNodeId = nodeId;
    state.navigationCount += 1;
    state.restore = null;
}

/** Shows a module's Quizzes or Interview Questions page, at a quiz or question when `anchorId` names one. */
function showAssessment(state: CurriculumState, moduleId: string, kind: AssessmentKind, anchorId: string | null) {
    const id = assessmentNodeId(moduleId, kind);
    state.selectedAssessment = { moduleId, kind };
    state.selectedNodeId = anchorId ?? id;
    state.activeNodeId = id;
    state.navigationCount += 1;
    state.restore = null;
}

/**
 * The address of what the app shows, as a deep-link path ("13.5.2.1", "13.quizzes/13-quiz-2"), or "" before anything
 * is picked. Each distinct path is one place in the browser's history.
 */
export function locationPath(state: CurriculumState): string {
    const { selectedAssessment, selectedNodeId } = state;

    if (selectedAssessment) {
        const page = assessmentNodeId(selectedAssessment.moduleId, selectedAssessment.kind);
        return selectedNodeId && selectedNodeId !== page ? `${page}/${selectedNodeId}` : page;
    }

    return selectedNodeId ?? "";
}

export const fetchCurriculum = createAsyncThunk("curriculum/fetch", loadCurriculum, {
    condition: (_arg, { getState }) => (getState() as RootState).curriculum.status === "idle",
});

const curriculumSlice = createSlice({
    name: "curriculum",
    initialState,
    reducers: {
        /**
         * Picks a lesson, topic, section or subsection by its dotted ID, e.g. "13.5.2.1", and opens the page that shows
         * it: a lesson's overview, or else its topic's page. A topic's "2.1.1.quizzes" is on the topic's page too.
         */
        nodeSelected(state, action: PayloadAction<string>) {
            showAnchor(state, action.payload, action.payload);
        },
        practiceFromSet(state, action: PayloadAction<string | null>) {
            state.practiceFrom = action.payload;
        },
        practiceSpotSet(state, action: PayloadAction<string>) {
            state.practiceSpot = action.payload;
        },
        /** The reader closed a topic's Quiz or Interview Questions panel: the place is the topic's page again. */
        panelClosed(state) {
            state.selectedNodeId = state.selectedPageId;
            state.restore = null;
            state.keptAt = state.navigationCount;
        },
        /**
         * Opens a deep link to one element of a lesson page, such as a code example ("13.5.2.1.1-example-2"), and
         * scrolls to it. The contents menu highlights the node that holds it.
         */
        anchorSelected(state, action: PayloadAction<{ anchorId: string; nodeId: string }>) {
            showAnchor(state, action.payload.anchorId, action.payload.nodeId);
        },
        /** Opens a module's Quizzes or Interview Questions page. The open lesson is remembered but not shown. */
        assessmentSelected(state, action: PayloadAction<{ moduleId: string; kind: AssessmentKind }>) {
            showAssessment(state, action.payload.moduleId, action.payload.kind, null);
        },
        /**
         * Opens a deep link to one question on a module's Quizzes or Interview Questions page, such as "13-quiz-2-q4"
         * or "13-iq-4". The page opens the quiz that holds it and scrolls to it.
         */
        assessmentAnchorSelected(state, action: PayloadAction<{ moduleId: string; kind: AssessmentKind; anchorId: string }>) {
            const { moduleId, kind, anchorId } = action.payload;
            showAssessment(state, moduleId, kind, anchorId);
        },
        /** Starts one of a module's quizzes, or goes back to the list of them with null. */
        quizOpened(state, action: PayloadAction<{ moduleId: string; quizId: string | null }>) {
            showAssessment(state, action.payload.moduleId, "quizzes", action.payload.quizId);
        },
        /**
         * Goes to a place by its deep-link path, from the address bar or from the browser's Back and Forward. Back and
         * Forward also bring back the highlighted menu item and the scroll position. A path that isn't a place, such
         * as "", shows the page from before anything was picked.
         */
        locationRestored(
            state,
            action: PayloadAction<{
                path: string;
                activeNodeId?: string | null;
                scroll?: SavedScroll | null;
                leavingMenu?: boolean;
            }>,
        ) {
            const { path, activeNodeId, scroll } = action.payload;
            const target = parseDeepLink(`#/${path}`);

            if (!target) {
                state.selectedAssessment = null;
                state.selectedPageId = null;
                state.selectedNodeId = null;
                state.activeNodeId = null;
                state.navigationCount += 1;
                state.restore = null;
                return;
            }

            if (target.page === "lesson") {
                showAnchor(state, target.anchorId, target.nodeId);
            } else {
                showAssessment(state, target.moduleId, target.kind, target.anchorId);
            }

            if (action.payload.leavingMenu) {
                state.menuLeftCount += 1;
            }

            if (activeNodeId) {
                state.activeNodeId = activeNodeId;
            }

            state.restore = scroll ?? null;
        },
        /** Shows this node in the contents menu and highlights it there, without moving the page. */
        menuRevealRequested(state, action: PayloadAction<string>) {
            state.activeNodeId = action.payload;
            state.revealCount += 1;
        },
        /** The reader left for a page on a phone without picking it in the menu, which closes as for a pick. */
        menuLeft(state) {
            state.menuLeftCount += 1;
        },
        /** The reader scrolled the lesson to this node. Unlike a pick, it doesn't scroll the lesson. */
        nodeInView(state, action: PayloadAction<string>) {
            state.activeNodeId = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCurriculum.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(fetchCurriculum.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.data = action.payload.curriculum;
                state.source = action.payload.source;
            })
            .addCase(fetchCurriculum.rejected, (state, action) => {
                state.status = "failed";
                state.error = action.error.message ?? "Could not load the curriculum";
            });
    },
});

export const {
    nodeSelected,
    anchorSelected,
    panelClosed,
    practiceFromSet,
    practiceSpotSet,
    assessmentAnchorSelected,
    nodeInView,
    assessmentSelected,
    quizOpened,
    locationRestored,
    menuRevealRequested,
    menuLeft,
} = curriculumSlice.actions;
export default curriculumSlice.reducer;

const selectPages = createSelector([(state: RootState) => state.curriculum.data], (data) =>
    data ? listPages(data.modules) : [],
);

// Memoized, so components that read the pick don't re-render, and effects that depend on it don't re-run, on every
// unrelated state change.
export const selectSelectedPage = createSelector(
    [selectPages, (state: RootState) => state.curriculum.selectedPageId],
    (pages, selectedPageId): Page | null => pages.find((page) => page.id === selectedPageId) ?? null,
);

export const selectSelectedAssessmentModule = createSelector(
    [(state: RootState) => state.curriculum.data, (state: RootState) => state.curriculum.selectedAssessment],
    (data, selectedAssessment): { module: CurriculumModule; kind: AssessmentKind } | null => {
        const module = selectedAssessment && data?.modules.find((m) => m.id === selectedAssessment.moduleId);

        return module && selectedAssessment ? { module, kind: selectedAssessment.kind } : null;
    },
);
