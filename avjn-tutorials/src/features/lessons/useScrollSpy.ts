import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { nodeInView } from "../curriculum/curriculumSlice";
import { uiZoom } from "../settings/uiZoom";
import { type RefObject, useEffect } from "react";

/** A heading counts as current once its top passes this far down the lesson pane. */
const LINE_RATIO = 0.25;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/**
 * Tells the contents menu which section or subsection the reader has scrolled to: the last one whose top is
 * above a line a quarter of the way down the lesson pane, or the page's own topic or lesson above its first section. Once the reader
 * reaches the bottom, the last heading in view wins, so short closing sections can still be reached.
 *
 * On desktop the lesson pane scrolls on its own; on phones the whole page does, so the observer's root follows the layout.
 * After a pick in the menu the spy waits for the reader to scroll by hand, so the jump to the picked item never
 * moves the highlight off it (for example when the picked section is too near the end to reach the top). It waits the
 * same way after a tap on a level badge shows that item in the menu, which on phones scrolls the page up to the menu.
 */
export function useScrollSpy(
    pageRef: RefObject<HTMLElement | null>,
    pageId: string | null,
    ready: boolean,
    navigationCount: number,
) {
    const dispatch = useAppDispatch();
    const revealCount = useAppSelector((state) => state.curriculum.revealCount);

    useEffect(() => {
        const page = pageRef.current;
        const pane = page?.closest<HTMLElement>(".app-main");

        if (!ready || !page || !pane || !pageId) {
            return;
        }

        let paused = true;
        let last: string | null = null;
        let atBottom = false;
        let observers: IntersectionObserver[] = [];
        let root: HTMLElement | null = null;
        const end = page.querySelector<HTMLElement>(".lesson-end");

        const nodes = () => Array.from(page.querySelectorAll<HTMLElement>(".node[id], .subsection[id]"));

        function update() {
            // A phone hides the lesson behind the menu, and hidden headings have no place to read.
            if (paused || pane!.getClientRects().length === 0) {
                return;
            }

            const top = root ? root.getBoundingClientRect().top : 0;
            const height = root ? root.clientHeight * uiZoom() : window.innerHeight;
            const scrolled = root ? root.scrollTop > 0 : window.scrollY > 0;
            const line = atBottom && scrolled ? top + height : top + height * LINE_RATIO;
            let current = pageId!;

            for (const node of nodes()) {
                if (node.getBoundingClientRect().top > line + 1) {
                    break;
                }

                current = node.id;
            }

            if (current !== last) {
                last = current;
                dispatch(nodeInView(current));
            }
        }

        function observe() {
            observers.forEach((o) => o.disconnect());
            root = getComputedStyle(pane!).overflowY === "visible" ? null : pane!;

            const band = new IntersectionObserver(update, {
                root,
                rootMargin: `0px 0px -${(1 - LINE_RATIO) * 100}% 0px`,
            });

            nodes().forEach((node) => band.observe(node));

            const bottom = new IntersectionObserver(
                (entries) => {
                    atBottom = entries[entries.length - 1].isIntersecting;
                    update();
                },
                { root },
            );

            if (end) {
                bottom.observe(end);
            }

            observers = [band, bottom];
        }

        function resume() {
            if (paused) {
                paused = false;
                update();
            }
        }

        // Scrolling by hand anywhere but the menu or a dialog counts; a drag on the lesson pane's scrollbar does too.
        function outsideMenu(e: Event) {
            return !(e.target as HTMLElement).closest?.(".app-sidebar, [role=dialog], dialog");
        }

        function onScrollInput(e: Event) {
            if (outsideMenu(e)) {
                resume();
            }
        }

        function onKey(e: KeyboardEvent) {
            if (SCROLL_KEYS.has(e.key) && outsideMenu(e) && !(e.target as HTMLElement).closest("input, textarea, select")) {
                resume();
            }
        }

        // Re-pick the root when the layout switches between desktop and phone.
        function onResize() {
            const wanted = getComputedStyle(pane!).overflowY === "visible" ? null : pane;

            if (wanted !== root) {
                observe();
            }
        }

        observe();
        window.addEventListener("wheel", onScrollInput, { passive: true });
        window.addEventListener("touchmove", onScrollInput, { passive: true });
        pane.addEventListener("pointerdown", onScrollInput);
        window.addEventListener("keydown", onKey);
        window.addEventListener("resize", onResize);

        return () => {
            observers.forEach((o) => o.disconnect());
            window.removeEventListener("wheel", onScrollInput);
            window.removeEventListener("touchmove", onScrollInput);
            pane.removeEventListener("pointerdown", onScrollInput);
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", onResize);
        };
    }, [dispatch, pageRef, pageId, ready, navigationCount, revealCount]);
}
