import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { tutorial } from "../../app/tutorials";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
import type { CurriculumModule } from "../../types/curriculum";
import { STACKED_QUERY } from "../layout/useSidebarWidth";
import { fetchModuleContent } from "../lessons/lessonsSlice";
import { leaveMenuStep } from "../navigation/history";
import { Highlighted } from "../search/Highlighted";
import { SearchPanel } from "../search/SearchPanel";
import { useMenuSearch } from "../search/useMenuSearch";
import { uiZoom } from "../settings/uiZoom";
import { anchorSelected, assessmentAnchorSelected, assessmentSelected, nodeSelected, practiceFromSet } from "./curriculumSlice";
import { LevelLabel } from "./LevelLabel";
import { buildMenuTree, flattenVisible, type MenuItem, parentId } from "./menuTree";
import { type KeyboardEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

interface Props {
    modules: CurriculumModule[];
    /** Called when the reader picks an item. */
    onPick?: () => void;
}

/** Every ancestor of a dotted ID, e.g. "13.5.2.1" → ["13", "13.5", "13.5.2"]. */
function ancestorIds(id: string): string[] {
    const parts = id.split(".");
    return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join("."));
}

/** Until a module's content loads the menu lists only its topics, so a section or subsection shows as its topic. */
function menuIdFor(id: string | null, ids: Set<string>): string | null {
    let current = id;

    while (current !== null && !ids.has(current)) {
        current = parentId(current);
    }

    return current;
}

function collectIds(items: MenuItem[], into = new Set<string>()): Set<string> {
    for (const item of items) {
        into.add(item.id);
        collectIds(item.children, into);
    }

    return into;
}

/** Open flags for the path down to an item, the item included, so a picked topic shows its sections. */
function pathTo(id: string | null): Record<string, boolean> {
    return id === null ? {} : Object.fromEntries([...ancestorIds(id), id].map((part) => [part, true]));
}

interface Manual {
    /** The choices last while this matches the current pathKey or bulkKey. */
    key: string;
    /** After Expand all: everything is open but what `expanded` closes, including items whose module loads later. */
    all?: boolean;
    expanded: Record<string, boolean>;
}

const FIELD_TAGS = { text: "text", type: "type", code: "code", quizzes: "quiz", interview: "answer" } as const;

/** How long after the reader last touched the menu it stays put while the lesson scrolls. */
const MENU_IDLE_MS = 1500;

/**
 * After a tap on a level badge in the lesson. On phones the menu sits above the lesson, so bring the page up: all the way
 * to the top when the row fits on the first screen, else far enough to center the row. Then give the row the keyboard
 * focus and ring it briefly so the eye finds it. Where the menu scrolls on its own, the menu scrolls to it instead.
 */
function showFromBadge(row: HTMLElement) {
    if (window.matchMedia(STACKED_QUERY).matches) {
        const rowBottom = row.getBoundingClientRect().bottom + window.scrollY;

        if (rowBottom < window.innerHeight * 0.85) {
            window.scrollTo({ top: 0 });
        } else {
            row.scrollIntoView({ block: "center" });
        }
    }

    row.parentElement?.focus({ preventScroll: true });
    row.removeAttribute("data-revealed");
    // Reading the layout restarts the ring when the same row is shown twice in a row.
    void row.offsetWidth;
    row.setAttribute("data-revealed", "");
    row.addEventListener("animationend", () => row.removeAttribute("data-revealed"), { once: true });
}

/**
 * The contents menu: a tree of modules, their lessons, the lessons' topics, their sections and subsections.
 * It follows the WAI-ARIA tree pattern: arrow keys move, Right and Left open and close, Enter or Space picks.
 */
export function CurriculumTree({ modules, onPick }: Props) {
    const dispatch = useAppDispatch();
    const byModuleId = useAppSelector((state) => state.lessons.byModuleId);
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const activeNodeId = useAppSelector((state) => state.curriculum.activeNodeId);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const revealCount = useAppSelector((state) => state.curriculum.revealCount);
    const [seenReveal, setSeenReveal] = useState(revealCount);
    const [manual, setManual] = useState<Manual | null>(null);
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const treeRef = useRef<HTMLUListElement>(null);
    const lastMenuInput = useRef(0);
    const reveal = useRef<{ picked: boolean; badge?: boolean } | null>(null);
    const lastNavigation = useRef(navigationCount);
    const lastReveal = useRef(revealCount);
    const lessonTop = useRef<number | null>(null);
    const bulkFrom = useRef<HTMLElement | null>(null);

    const items = useMemo(() => buildMenuTree(modules, byModuleId, tutorial.topicPractice), [modules, byModuleId]);
    const allIds = useMemo(() => collectIds(items), [items]);
    // The highlight follows what the lesson shows: the last pick, then wherever the reader scrolls.
    const currentId = menuIdFor(activeNodeId ?? selectedNodeId, allIds);
    // Only the path to the current item is open. A toggle by hand lasts until the current item changes or is picked again.
    // Expand all and Collapse all last longer: scrolling the lesson leaves them be, and only the next pick undoes them.
    const pathKey = `${currentId}|${navigationCount}`;
    const bulkKey = `all|${navigationCount}`;
    const manualActive = manual !== null && (manual.key === pathKey || manual.key === bulkKey);

    // A tap on a level badge in the lesson makes that item current, which opens the path to it. After Expand all or
    // Collapse all, or a toggle by hand, keep those choices and open just the path on top of them.
    if (revealCount !== seenReveal) {
        setSeenReveal(revealCount);

        if (manualActive && currentId !== null) {
            setManual({
                ...manual,
                key: manual.key === bulkKey ? bulkKey : pathKey,
                expanded: { ...manual.expanded, ...pathTo(parentId(currentId)) },
            });
        }
    }

    const searchOpen = useAppSelector((state) => state.search.open);
    const search = useMenuSearch(items, modules);
    // While searching, the paths to all matches are open, and toggles by hand last until the search changes. They are
    // kept apart from the reader's own, so clearing the search puts the menu back as it was.
    const [searchManual, setSearchManual] = useState<Manual | null>(null);

    const hitPaths = useMemo(
        () => Object.fromEntries(search.hits.flatMap((hit) => ancestorIds(hit.id)).map((id) => [id, true])),
        [search.hits],
    );

    const searched = useMemo(() => {
        const own = searchManual?.key === search.key ? searchManual : null;
        const all = own?.all ? Object.fromEntries([...allIds].map((id) => [id, true])) : null;
        const none = own?.all === false;
        return { ...(all ?? (none ? {} : hitPaths)), ...own?.expanded };
    }, [searchManual, search.key, allIds, hitPaths]);

    const usual = useMemo(() => {
        if (!manualActive) {
            return pathTo(currentId);
        }

        return manual.all ? { ...Object.fromEntries([...allIds].map((id) => [id, true])), ...manual.expanded } : manual.expanded;
    }, [manualActive, manual, currentId, allIds]);

    const expanded = search.active ? searched : usual;

    const visible = useMemo(() => flattenVisible(items, expanded), [items, expanded]);
    const visibleIds = new Set(visible.map((item) => item.id));
    const tabStopId = [focusedId, currentId].find((id) => id !== null && visibleIds.has(id)) ?? visible[0]?.id ?? null;

    useEffect(() => {
        if (!currentId) {
            return;
        }

        const badge = revealCount !== lastReveal.current;
        reveal.current = { picked: badge || navigationCount !== lastNavigation.current, badge };
        lastNavigation.current = navigationCount;
        lastReveal.current = revealCount;
    }, [currentId, navigationCount, revealCount]);

    // On phones the menu sits above the lesson, so opening and closing its rows would shift what the reader is looking
    // at. Browsers with scroll anchoring keep the lesson still on their own; for the rest, make up the difference.
    useEffect(() => {
        const main = document.querySelector<HTMLElement>(".app-main");

        if (!main || CSS.supports("overflow-anchor", "auto")) {
            return;
        }

        const remember = () => {
            lessonTop.current = getComputedStyle(main).overflowY === "visible" ? main.getBoundingClientRect().top : null;
        };

        remember();
        window.addEventListener("scroll", remember, { passive: true });
        window.addEventListener("resize", remember);

        return () => {
            window.removeEventListener("scroll", remember);
            window.removeEventListener("resize", remember);
        };
    }, []);

    useLayoutEffect(() => {
        const main = document.querySelector<HTMLElement>(".app-main");
        const before = lessonTop.current;

        if (!main || before === null) {
            return;
        }

        const shift = main.getBoundingClientRect().top - before;

        // Only for changes from scrolling, and only while the reader is in the lesson rather than looking at the menu.
        const fromScrolling = navigationCount === lastNavigation.current && !manualActive && !search.active;

        if (shift !== 0 && fromScrolling && before < 0) {
            window.scrollBy(0, shift);
        }

        lessonTop.current = main.getBoundingClientRect().top;
    }, [expanded, navigationCount, manualActive, search.active]);

    // After Expand all or Collapse all the menu changes height, so keep the button that was pressed where the reader is.
    useLayoutEffect(() => {
        bulkFrom.current?.scrollIntoView({ block: "nearest" });
        bulkFrom.current = null;
    }, [expanded]);

    // Remember when the reader last used the menu, so scrolling the lesson doesn't pull the menu out from under them.
    useEffect(() => {
        const sidebar = treeRef.current?.closest<HTMLElement>(".app-sidebar");

        if (!sidebar) {
            return;
        }

        const touched = () => {
            lastMenuInput.current = performance.now();
        };

        const types = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"] as const;
        types.forEach((type) => sidebar.addEventListener(type, touched, { passive: true }));

        return () => types.forEach((type) => sidebar.removeEventListener(type, touched));
    }, []);

    // Keep the current item in view inside the menu, once its row is on screen. On phones the menu doesn't scroll on its
    // own, so leave the page be. A pick shows at once; a change from scrolling glides, unless reduced motion is asked for,
    // and waits while the reader is using the menu.
    useEffect(() => {
        const pending = reveal.current;
        const tree = treeRef.current;
        const sidebar = tree?.closest<HTMLElement>(".app-sidebar");
        const row = currentId ? tree?.querySelector(`[data-id="${currentId}"] > .tree-row`) : null;

        if (!pending || !sidebar || !row) {
            return;
        }

        reveal.current = null;

        if (pending.badge) {
            showFromBadge(row as HTMLElement);
        }

        if (sidebar.scrollHeight <= sidebar.clientHeight) {
            return;
        }

        if (!pending.picked && (search.active || performance.now() - lastMenuInput.current < MENU_IDLE_MS)) {
            return;
        }

        const rowBox = row.getBoundingClientRect();
        const sidebarBox = sidebar.getBoundingClientRect();
        // Expand all and Collapse all stay pinned to the menu's edges, so the room for rows is what lies between them.
        const pinnedTop = sidebar.querySelector(".tree-actions-top")?.getBoundingClientRect().bottom;
        const pinnedBottom = sidebar.querySelector(".tree-actions-bottom")?.getBoundingClientRect().top;
        const top = Math.max(sidebarBox.top, pinnedTop ?? sidebarBox.top);
        const bottom = Math.min(sidebarBox.bottom, pinnedBottom ?? sidebarBox.bottom);
        let delta = 0;

        if (pending.badge && (rowBox.top < top || rowBox.bottom > bottom)) {
            // A tap on a badge asked for this row, so put it in the middle of the menu.
            delta = (rowBox.top + rowBox.bottom) / 2 - (top + bottom) / 2;
        } else if (rowBox.top < top) {
            delta = rowBox.top - top - 8;
        } else if (rowBox.bottom > bottom) {
            delta = rowBox.bottom - bottom + 8;
        }

        if (delta !== 0) {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            sidebar.scrollTo({
                top: sidebar.scrollTop + delta / uiZoom(),
                behavior: pending.picked || reduce ? "auto" : "smooth",
            });
        }
    });

    // Previous and Next bring their match into view. A new search does too, but only where the menu scrolls on its
    // own: on a phone that would move the page while the reader types.
    const currentHit = search.hits[search.index]?.id;
    const shownHit = useRef("");

    useEffect(() => {
        const row = currentHit ? treeRef.current?.querySelector<HTMLElement>(`[data-id="${currentHit}"] > .tree-row`) : null;
        const sidebar = treeRef.current?.closest<HTMLElement>(".app-sidebar");
        const at = `${search.key}|${search.moves}`;

        if (!row || !sidebar || shownHit.current === at) {
            return;
        }

        shownHit.current = at;

        if (search.moves === 0 && sidebar.scrollHeight <= sidebar.clientHeight) {
            return;
        }

        row.scrollIntoView({ block: "nearest" });
    });

    function loadContent(item: MenuItem) {
        dispatch(fetchModuleContent(item.module));
    }

    function setOpen(item: MenuItem, open: boolean) {
        if (open) {
            loadContent(item);
        }

        if (search.active) {
            const own = searchManual?.key === search.key ? searchManual : null;
            setSearchManual({ key: search.key, all: own?.all, expanded: { ...own?.expanded, [item.id]: open } });
            return;
        }

        // A toggle after Expand all or Collapse all keeps that choice going.
        const key = manual?.key === bulkKey ? bulkKey : pathKey;
        setManual({ key, all: manualActive && manual.all, expanded: { ...expanded, [item.id]: open } });
    }

    function setAllOpen(open: boolean, button: HTMLElement) {
        if (open) {
            // Topics list their sections and subsections only once their module's content has loaded.
            modules.forEach((module) => dispatch(fetchModuleContent(module)));
        }

        if (search.active) {
            setSearchManual({ key: search.key, all: open, expanded: {} });
        } else {
            setManual({ key: bulkKey, all: open, expanded: {} });
        }
        bulkFrom.current = button;
    }

    function renderBulkActions(place: "top" | "bottom") {
        return (
            <Tag name="BulkActions">
                <div className={`tree-actions tree-actions-${place}`} role="group" aria-label="Expand or collapse the contents">
                    <Tag name="ExpandAllButton">
                        <button type="button" className="tree-action" onClick={(e) => setAllOpen(true, e.currentTarget)}>
                            <span className="tree-action-icon expand" aria-hidden="true" />
                            Expand all
                        </button>
                    </Tag>
                    <Tag name="CollapseAllButton">
                        <button type="button" className="tree-action" onClick={(e) => setAllOpen(false, e.currentTarget)}>
                            <span className="tree-action-icon collapse" aria-hidden="true" />
                            Collapse all
                        </button>
                    </Tag>
                </div>
            </Tag>
        );
    }

    function select(item: MenuItem) {
        // The pick becomes the current item, which opens the path to it.
        loadContent(item);

        // A match in a code example or a question goes to that exact place.
        const anchor = search.byId.get(item.id)?.anchor;

        leaveMenuStep(anchor ?? item.id);
        dispatch(practiceFromSet(null));

        // A module's Quizzes and Interview Questions are pages of their own; a topic's are part of its page.
        if ((item.level === "quizzes" || item.level === "interview") && item.depth === 1) {
            const page = { moduleId: item.module.id, kind: item.level };
            dispatch(
                anchor
                    ? assessmentAnchorSelected({ ...page, anchorId: anchor.slice(anchor.indexOf("/") + 1) })
                    : assessmentSelected(page),
            );
        } else {
            dispatch(anchor ? anchorSelected({ anchorId: anchor, nodeId: item.id }) : nodeSelected(item.id));
        }

        onPick?.();
    }

    function focusItem(id: string) {
        setFocusedId(id);
        treeRef.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
    }

    function onKeyDown(e: KeyboardEvent<HTMLUListElement>) {
        const id = (e.target as HTMLElement).closest<HTMLElement>("[role=treeitem]")?.dataset.id;
        const index = visible.findIndex((item) => item.id === id);
        const item = visible[index];

        if (!item) {
            return;
        }

        const open = Boolean(expanded[item.id]);
        let handled = true;

        switch (e.key) {
            case "ArrowDown":
                if (index < visible.length - 1) {
                    focusItem(visible[index + 1].id);
                }
                break;
            case "ArrowUp":
                if (index > 0) {
                    focusItem(visible[index - 1].id);
                }
                break;
            case "Home":
                focusItem(visible[0].id);
                break;
            case "End":
                focusItem(visible[visible.length - 1].id);
                break;
            case "ArrowRight":
                if (item.expandable && !open) {
                    setOpen(item, true);
                } else if (open && item.children.length > 0) {
                    focusItem(item.children[0].id);
                }
                break;
            case "ArrowLeft": {
                const parent = parentId(item.id);

                if (item.expandable && open) {
                    setOpen(item, false);
                } else if (parent) {
                    focusItem(parent);
                }
                break;
            }
            case "Enter":
            case " ":
                select(item);
                break;
            default:
                handled = false;
        }

        if (handled) {
            e.preventDefault();
        }
    }

    function renderItem(item: MenuItem, index: number, siblings: MenuItem[]) {
        const open = item.expandable && Boolean(expanded[item.id]);
        const selected = item.id === currentId;
        const onPath = !selected && currentId !== null && currentId.startsWith(`${item.id}.`);

        const hit = search.byId.get(item.id);
        const hitClass = hit ? ` hit${item.id === currentHit ? " hit-current" : ""}` : "";

        return (
            <Tag key={item.id} name="TreeItem">
                <li
                    role="treeitem"
                    className={`tree-item tree-${item.level}`}
                    data-id={item.id}
                    aria-level={item.depth + 1}
                    aria-posinset={index + 1}
                    aria-setsize={siblings.length}
                    aria-expanded={item.expandable ? open : undefined}
                    aria-selected={selected}
                    tabIndex={item.id === tabStopId ? 0 : -1}
                    onFocus={(e) => {
                        if (e.target === e.currentTarget) {
                            setFocusedId(item.id);
                        }
                    }}
                >
                    <Tag name="Row">
                        <div
                            className={`tree-row${selected ? " selected" : ""}${onPath ? " on-path" : ""}${hitClass}`}
                            // The badge opens or closes what is under the item; the rest of the row shows its page.
                            onClick={(e) => {
                                if (item.expandable && (e.target as HTMLElement).closest(".level-label")) {
                                    setOpen(item, !open);
                                } else {
                                    select(item);
                                }
                            }}
                        >
                            {item.expandable ? (
                                <Tag name="Toggle">
                                    <span
                                        className={`tree-toggle${open ? " open" : ""}`}
                                        aria-hidden="true"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setOpen(item, !open);
                                        }}
                                    />
                                </Tag>
                            ) : (
                                <Tag name="Toggle">
                                    <span className="tree-toggle leaf" aria-hidden="true" />
                                </Tag>
                            )}
                            <LevelLabel id={item.id} />
                            <Tag name="Title">
                                <span className="tree-title">
                                    {hit?.field === "title" && search.matcher ? (
                                        <Highlighted text={item.title} matcher={search.matcher} />
                                    ) : (
                                        breakable(item.title, true)
                                    )}
                                    {hit && hit.field !== "title" && item.level !== "quizzes" && item.level !== "interview" && (
                                        <>
                                            {" "}
                                            <span className="hit-field">{FIELD_TAGS[hit.field]}</span>
                                        </>
                                    )}
                                    {item.soon && <span className="badge">soon</span>}
                                </span>
                            </Tag>
                        </div>
                    </Tag>
                    {open && (
                        <ul role="group">
                            {item.loading ? (
                                <Tag name="Loading">
                                    <li role="none" className="tree-item tree-loading">
                                        <div className="tree-row muted">Loading…</div>
                                    </li>
                                </Tag>
                            ) : (
                                item.children.map((child, i) => renderItem(child, i, item.children))
                            )}
                        </ul>
                    )}
                </li>
            </Tag>
        );
    }

    return (
        <Tag name="CurriculumTree">
            <nav className="curriculum-tree" aria-label="Contents">
                {searchOpen && <SearchPanel search={search} />}
                {renderBulkActions("top")}
                <ul role="tree" aria-label="Contents" ref={treeRef} onKeyDown={onKeyDown}>
                    {items.map((item, i) => renderItem(item, i, items))}
                </ul>
                {renderBulkActions("bottom")}
            </nav>
        </Tag>
    );
}
