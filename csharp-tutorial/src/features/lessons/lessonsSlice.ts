import { fetchJson, type LoadStatus } from "../../app/content";
import type { RootState } from "../../app/store";
import type { CurriculumModule } from "../../types/curriculum";
import { type ContentNode, isSubsection, type ModuleContent } from "../../types/lesson";
import { fetchDefinitions, fillDefinitions } from "./typeDefinitions";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

interface ModuleEntry {
    status: LoadStatus;
    error: string | null;
    content: ModuleContent | null;
}

interface LessonsState {
    /** Module content files, fetched on demand and keyed by module ID. */
    byModuleId: Record<string, ModuleEntry>;
}

const initialState: LessonsState = {
    byModuleId: {},
};

type ModuleRef = Pick<CurriculumModule, "id" | "contentFile">;

export const fetchModuleContent = createAsyncThunk(
    "lessons/fetchModule",
    async (module: ModuleRef) => {
        const [content, definitions] = await Promise.all([
            fetchJson<ModuleContent>(module.contentFile ?? ""),
            fetchDefinitions(),
        ]);

        return fillDefinitions(content, definitions);
    },
    {
        condition: (module, { getState }) => {
            const entry = (getState() as RootState).lessons.byModuleId[module.id];

            return module.contentFile !== null && (!entry || entry.status === "failed");
        },
    },
);

const lessonsSlice = createSlice({
    name: "lessons",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchModuleContent.pending, (state, action) => {
                state.byModuleId[action.meta.arg.id] = {
                    status: "loading",
                    error: null,
                    content: null,
                };
            })
            .addCase(fetchModuleContent.fulfilled, (state, action) => {
                state.byModuleId[action.meta.arg.id] = {
                    status: "succeeded",
                    error: null,
                    content: action.payload,
                };
            })
            .addCase(fetchModuleContent.rejected, (state, action) => {
                state.byModuleId[action.meta.arg.id] = {
                    status: "failed",
                    error: action.error.message ?? "Could not load the module",
                    content: null,
                };
            });
    },
});

export default lessonsSlice.reducer;

export function selectModuleEntry(state: RootState, moduleId: string): ModuleEntry | undefined {
    return state.lessons.byModuleId[moduleId];
}

export function findNode(root: ContentNode, id: string): ContentNode | null {
    if (root.id === id) {
        return root;
    }

    if (isSubsection(root)) {
        return null;
    }

    for (const child of root.children) {
        const found = findNode(child, id);

        if (found) {
            return found;
        }
    }

    return null;
}
