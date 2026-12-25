/** The Next block at the end of a topic's page: it names only the page it goes to. */
import { listPages } from "../../src/features/curriculum/pages";
import { PageNav } from "../../src/features/lessons/PageNav";
import { OUTLINE, renderWithOutline } from "./render";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const pages = listPages(OUTLINE.modules);

function renderAt(id: string, onPick = () => {}) {
    return renderWithOutline(<PageNav current={pages.find((page) => page.id === id)!} onPick={onPick} />, OUTLINE);
}

describe("Next block", () => {
    it("follows the reading order: module, lesson, its topics, then the next", () => {
        expect(pages.map((page) => page.id)).toEqual(["1", "1.1", "1.1.1", "1.1.2", "1.2", "1.2.1", "2", "2.1", "2.1.1"]);
    });

    it.each([
        ["the next topic alone", "1.1.1", "T2", "Second topic", "1.1.2"],
        ["the next lesson alone", "1.1.2", "L2", "Second lesson", "1.2"],
        ["the next module alone", "1.2.1", "M2", "Second module", "2"],
    ])("names %s and goes there", async (_what, from, badge, title, to) => {
        const onPick = vi.fn();
        const { store } = renderAt(from, onPick);
        const button = within(screen.getByRole("navigation", { name: "Next page" })).getByRole("button");

        // The badge and title and nothing else: no parent's name or badge.
        expect(button.textContent).toBe(`${badge}${title}`);

        await userEvent.click(button);
        expect(store.getState().curriculum.selectedPageId).toBe(to);
        expect(onPick).toHaveBeenCalledOnce();
    });

    it.each(["1", "1.1", "2.1.1"])("is absent on page %s (a list, or the last page)", (id) => {
        renderAt(id);
        expect(screen.queryByRole("navigation", { name: "Next page" })).not.toBeInTheDocument();
    });
});
