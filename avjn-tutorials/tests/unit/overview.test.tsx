/** A module's page lists its lessons, a lesson's page its topics. */
import { LessonOverview, ModuleOverview } from "../../src/features/lessons/LessonOverview";
import { OUTLINE, renderWithOutline } from "./render";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const [module] = OUTLINE.modules;

describe("module and lesson pages", () => {
    it("lists a module's lessons, and a title opens the lesson", async () => {
        const onPick = vi.fn();
        const { store, container } = renderWithOutline(<ModuleOverview module={module} onPick={onPick} />, OUTLINE);

        expect([...container.querySelectorAll(".topic-open")].map((b) => b.textContent)).toEqual([
            "First lesson",
            "Second lesson",
        ]);

        await userEvent.click(screen.getByRole("button", { name: "Second lesson" }));
        expect(store.getState().curriculum.selectedPageId).toBe("1.2");
        expect(onPick).toHaveBeenCalledOnce();
    });

    it("lists a lesson's topics, and picking one again still works", async () => {
        const { store } = renderWithOutline(<LessonOverview lesson={module.lessons[0]} onPick={() => {}} />, OUTLINE);
        const topic = screen.getByRole("button", { name: "Second topic" });

        await userEvent.click(topic);
        await userEvent.click(topic);
        expect(store.getState().curriculum.selectedPageId).toBe("1.1.2");
        expect(store.getState().curriculum.navigationCount).toBe(2);
    });

    it("shows the item in the menu from its badge, without leaving the page", async () => {
        const { store } = renderWithOutline(<ModuleOverview module={module} onPick={() => {}} />, OUTLINE);

        await userEvent.click(screen.getByRole("button", { name: /^L2: show/ }));
        expect(store.getState().curriculum.activeNodeId).toBe("1.2");
        expect(store.getState().curriculum.selectedPageId).toBeNull();
    });
});
