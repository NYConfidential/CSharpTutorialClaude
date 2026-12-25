/** Renders one part of the app with its own store, holding the outline given. */
import curriculumReducer, { fetchCurriculum } from "../../src/features/curriculum/curriculumSlice";
import type { Curriculum } from "../../src/types/curriculum";
import { configureStore } from "@reduxjs/toolkit";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";

export function renderWithOutline(element: ReactElement, curriculum: Curriculum) {
    const store = configureStore({ reducer: { curriculum: curriculumReducer } });
    store.dispatch(fetchCurriculum.fulfilled({ curriculum, source: "files" }, "test"));
    return { store, ...render(<Provider store={store}>{element}</Provider>) };
}

/** Two modules: the first with two lessons of two topics and one topic. */
export const OUTLINE: Curriculum = {
    version: 1,
    title: "Test",
    modules: [
        {
            id: "1",
            order: 1,
            title: "First module",
            contentFile: null,
            topicPractice: true,
            lessons: [
                {
                    id: "1.1",
                    order: 1,
                    title: "First lesson",
                    topics: [
                        { id: "1.1.1", order: 1, title: "First topic" },
                        { id: "1.1.2", order: 2, title: "Second topic" },
                    ],
                },
                { id: "1.2", order: 2, title: "Second lesson", topics: [{ id: "1.2.1", order: 1, title: "Third topic" }] },
            ],
        },
        {
            id: "2",
            order: 2,
            title: "Second module",
            contentFile: null,
            topicPractice: true,
            lessons: [{ id: "2.1", order: 1, title: "Other lesson", topics: [{ id: "2.1.1", order: 1, title: "Last topic" }] }],
        },
    ],
};
