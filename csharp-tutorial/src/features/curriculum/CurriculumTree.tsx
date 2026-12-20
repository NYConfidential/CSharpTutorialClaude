import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CurriculumModule } from "../../types/curriculum";
import { fetchModuleContent } from "../lessons/lessonsSlice";
import { lessonSelected, nodeSelected } from "./curriculumSlice";
import { LevelLabel } from "./LevelLabel";
import { buildMenuTree, flattenVisible, type MenuItem, parentId } from "./menuTree";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

interface Props {
    modules: CurriculumModule[];
}

/** Every ancestor of a dotted ID, e.g. "13.5.2.1" → ["13", "13.5", "13.5.2"]. */
function ancestorIds(id: string): string[] {
    const parts = id.split(".");
    return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join("."));
}

/**
 * The contents menu: a tree of modules, their lessons, the lessons' topics and the topics' sections.
 * It follows the WAI-ARIA tree pattern: arrow keys move, Right and Left open and close, Enter or Space picks.
 */
export function CurriculumTree({ modules }: Props) {
    const dispatch = useAppDispatch();
    const byModuleId = useAppSelector((state) => state.lessons.byModuleId);
    const selectedNodeId = useAppSelector((state) => state.curriculum.selectedNodeId);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const treeRef = useRef<HTMLUListElement>(null);

    const items = useMemo(() => buildMenuTree(modules, byModuleId), [modules, byModuleId]);
    const visible = useMemo(() => flattenVisible(items, expanded), [items, expanded]);
    const visibleIds = new Set(visible.map((item) => item.id));
    const tabStopId = [focusedId, selectedNodeId].find((id) => id !== null && visibleIds.has(id)) ?? visible[0]?.id ?? null;

    // Keep the picked item in view inside the menu. On phones the menu doesn't scroll on its own, so leave the page be.
    useEffect(() => {
        const tree = treeRef.current;
        const sidebar = tree?.closest<HTMLElement>(".app-sidebar");
        const row = selectedNodeId ? tree?.querySelector(`[data-id="${selectedNodeId}"] > .tree-row`) : null;

        if (!sidebar || !row || sidebar.scrollHeight <= sidebar.clientHeight) {
            return;
        }

        const rowBox = row.getBoundingClientRect();
        const sidebarBox = sidebar.getBoundingClientRect();

        if (rowBox.top < sidebarBox.top) {
            sidebar.scrollTop += rowBox.top - sidebarBox.top - 8;
        } else if (rowBox.bottom > sidebarBox.bottom) {
            sidebar.scrollTop += rowBox.bottom - sidebarBox.bottom + 8;
        }
    }, [selectedNodeId, navigationCount]);

    function loadContent(item: MenuItem) {
        dispatch(fetchModuleContent(item.module));
    }

    function setOpen(item: MenuItem, open: boolean) {
        if (open) {
            loadContent(item);
        }

        setExpanded((prev) => ({ ...prev, [item.id]: open }));
    }

    function select(item: MenuItem) {
        if (item.level === "module") {
            setOpen(item, !expanded[item.id]);
            return;
        }

        loadContent(item);
        setExpanded((prev) => {
            const next = { ...prev };

            for (const id of ancestorIds(item.id)) {
                next[id] = true;
            }

            if (item.expandable) {
                next[item.id] = true;
            }

            return next;
        });
        dispatch(item.level === "lesson" ? lessonSelected(item.id) : nodeSelected(item.id));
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
        const selected = item.id === selectedNodeId;
        const onPath = !selected && selectedNodeId !== null && selectedNodeId.startsWith(`${item.id}.`);

        return (
            <li
                key={item.id}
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
                <div className={`tree-row${selected ? " selected" : ""}${onPath ? " on-path" : ""}`} onClick={() => select(item)}>
                    {item.expandable ? (
                        <span
                            className={`tree-toggle${open ? " open" : ""}`}
                            aria-hidden="true"
                            onClick={(e) => {
                                e.stopPropagation();
                                setOpen(item, !open);
                            }}
                        />
                    ) : (
                        <span className="tree-toggle leaf" aria-hidden="true" />
                    )}
                    <LevelLabel id={item.id} />
                    <span className="tree-title">
                        {item.title}
                        {item.soon && <span className="badge">soon</span>}
                    </span>
                </div>
                {open && (
                    <ul role="group">
                        {item.loading ? (
                            <li role="none" className="tree-item tree-loading">
                                <div className="tree-row muted">Loading…</div>
                            </li>
                        ) : (
                            item.children.map((child, i) => renderItem(child, i, item.children))
                        )}
                    </ul>
                )}
            </li>
        );
    }

    return (
        <nav className="curriculum-tree" aria-label="Contents">
            <ul role="tree" aria-label="Contents" ref={treeRef} onKeyDown={onKeyDown}>
                {items.map((item, i) => renderItem(item, i, items))}
            </ul>
        </nav>
    );
}
