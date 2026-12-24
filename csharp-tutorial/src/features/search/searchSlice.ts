/** The search panel's state: whether it is open, what is typed and the reader's search options, which are kept. */

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** What besides the titles a search looks through. */
export type SearchArea = "text" | "types" | "quizzes" | "interview";

export interface SearchOptions {
    matchCase: boolean;
    wholeWord: boolean;
    /** The words as typed, or each word wherever it is. */
    match: "phrase" | "any";
    areas: Record<SearchArea, boolean>;
    /** Code examples, exercise code and the code in questions. */
    code: boolean;
    regex: boolean;
}

export interface SearchState {
    open: boolean;
    query: string;
    options: SearchOptions;
}

export const DEFAULT_OPTIONS: SearchOptions = {
    matchCase: false,
    wholeWord: false,
    match: "phrase",
    areas: { text: true, types: false, quizzes: false, interview: false },
    code: false,
    regex: false,
};

const STORAGE_KEY = "csharp-tutorial:search-options";

function loadOptions(): SearchOptions {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<SearchOptions>;
        return { ...DEFAULT_OPTIONS, ...saved, areas: { ...DEFAULT_OPTIONS.areas, ...saved.areas } };
    } catch {
        return DEFAULT_OPTIONS;
    }
}

/** Keeps the options for the next visit; the typed text isn't kept. */
export function saveSearchOptions(options: SearchOptions): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    } catch {
        // Storage can be unavailable (private mode); the options then last only for this visit.
    }
}

const searchSlice = createSlice({
    name: "search",
    initialState: (): SearchState => ({ open: false, query: "", options: loadOptions() }),
    reducers: {
        searchOpened(state) {
            state.open = true;
        },
        /** Closing clears what was typed, which puts the menu back as it was. */
        searchClosed(state) {
            state.open = false;
            state.query = "";
        },
        queryChanged(state, action: PayloadAction<string>) {
            state.query = action.payload;
        },
        optionsChanged(state, action: PayloadAction<SearchOptions>) {
            state.options = action.payload;
        },
    },
});

export const { searchOpened, searchClosed, queryChanged, optionsChanged } = searchSlice.actions;
export default searchSlice.reducer;
