import "./search.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import { LevelLabel } from "../curriculum/LevelLabel";
import { levelPath } from "../curriculum/levelLabels";
import { MIN_LENGTH } from "./matcher";
import {
    optionsChanged,
    queryChanged,
    saveSearchOptions,
    type SearchArea,
    searchClosed,
    type SearchOptions,
} from "./searchSlice";
import type { MenuSearch } from "./useMenuSearch";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

const AREAS: [SearchArea, string][] = [
    ["text", "Lesson text"],
    ["types", "Type definitions"],
    ["quizzes", "Quizzes"],
    ["interview", "Interview answers"],
];

/** The id of the search box, which the header's Search button gives the keyboard. */
export const SEARCH_INPUT_ID = "menu-search";

function Check({ type = "checkbox", checked, disabled, onChange, children }: CheckProps) {
    return (
        <label className="search-choice">
            <input type={type} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
            <span>{children}</span>
        </label>
    );
}

interface CheckProps {
    type?: "checkbox" | "radio";
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
    children: ReactNode;
}

/** The search box, the number of matches with Previous and Next, and the search options, above the contents menu. */
export function SearchPanel({ search }: { search: MenuSearch }) {
    const dispatch = useAppDispatch();
    const query = useAppSelector((state) => state.search.query);
    const options = useAppSelector((state) => state.search.options);
    const [showOptions, setShowOptions] = useState(false);
    const panel = useRef<HTMLDivElement>(null);
    const { hits, index, error } = search;
    const current = hits[index];

    // The menu's own pinned buttons, and a match brought into view, have to sit below the panel.
    useLayoutEffect(() => {
        const box = panel.current;
        const host = box?.closest<HTMLElement>(".curriculum-tree");

        if (!box || !host) {
            return;
        }

        const observer = new ResizeObserver(() => {
            const pinned = getComputedStyle(box).position === "sticky";
            host.style.setProperty("--search-height", `${pinned ? box.offsetHeight : 0}px`);
        });

        observer.observe(box);

        return () => {
            observer.disconnect();
            host.style.removeProperty("--search-height");
        };
    }, []);

    function change(changes: Partial<SearchOptions>) {
        const next = { ...options, ...changes };
        saveSearchOptions(next);
        dispatch(optionsChanged(next));
    }

    function status(): string {
        if (error) {
            return error;
        }

        if (!search.active) {
            return `Type ${MIN_LENGTH} or more characters.`;
        }

        if (!hits.length) {
            return search.loading ? "Searching…" : "No matches.";
        }

        return `${index + 1} of ${hits.length}`;
    }

    return (
        <Tag name="SearchPanel">
            <div
                className={`search-panel${showOptions ? " with-options" : ""}`}
                ref={panel}
                role="search"
                aria-label="Search this tutorial"
            >
                <div className="search-row">
                    <Tag name="SearchInput">
                        <input
                            id={SEARCH_INPUT_ID}
                            type="search"
                            value={query}
                            placeholder="Search this tutorial"
                            aria-label="Search this tutorial"
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="next"
                            onChange={(e) => dispatch(queryChanged(e.target.value))}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    search.step(e.shiftKey ? -1 : 1);
                                } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    dispatch(query ? queryChanged("") : searchClosed());
                                }
                            }}
                        />
                    </Tag>
                    <Tag name="CloseButton">
                        <button
                            type="button"
                            className="search-button"
                            aria-label="Close search"
                            onClick={() => dispatch(searchClosed())}
                        >
                            ×
                        </button>
                    </Tag>
                </div>
                <div className="search-row">
                    <Tag name="Status">
                        <p className="search-status" role="status">
                            {status()}
                            {current && (
                                <span className="search-where" title={levelPath(current.id)}>
                                    {" "}
                                    <LevelLabel id={current.id} variant="path" />
                                </span>
                            )}
                        </p>
                    </Tag>
                    <Tag name="PreviousButton">
                        <button
                            type="button"
                            className="search-button"
                            aria-label="Previous match"
                            disabled={!hits.length}
                            onClick={() => search.step(-1)}
                        >
                            ‹
                        </button>
                    </Tag>
                    <Tag name="NextButton">
                        <button
                            type="button"
                            className="search-button"
                            aria-label="Next match"
                            disabled={!hits.length}
                            onClick={() => search.step(1)}
                        >
                            ›
                        </button>
                    </Tag>
                </div>
                <Tag name="OptionsToggle">
                    <button
                        type="button"
                        className="search-options-toggle"
                        aria-expanded={showOptions}
                        onClick={() => setShowOptions(!showOptions)}
                    >
                        Search options
                    </button>
                </Tag>
                {showOptions && (
                    <Tag name="SearchOptions">
                        <div className="search-options">
                            <fieldset>
                                <legend>Matching</legend>
                                <Check checked={options.matchCase} onChange={(matchCase) => change({ matchCase })}>
                                    Match case
                                </Check>
                                <Check checked={options.wholeWord} onChange={(wholeWord) => change({ wholeWord })}>
                                    Whole word
                                </Check>
                                <Check
                                    type="radio"
                                    checked={options.match === "phrase"}
                                    disabled={options.regex}
                                    onChange={() => change({ match: "phrase" })}
                                >
                                    Exact phrase
                                </Check>
                                <Check
                                    type="radio"
                                    checked={options.match === "any"}
                                    disabled={options.regex}
                                    onChange={() => change({ match: "any" })}
                                >
                                    Any word
                                </Check>
                            </fieldset>
                            <fieldset>
                                <legend>Look in</legend>
                                <Check checked disabled onChange={() => {}}>
                                    Titles
                                </Check>
                                {AREAS.map(([area, name]) => (
                                    <Check
                                        key={area}
                                        checked={options.areas[area]}
                                        onChange={(on) => change({ areas: { ...options.areas, [area]: on } })}
                                    >
                                        {name}
                                    </Check>
                                ))}
                                <Check checked={options.code} onChange={(code) => change({ code })}>
                                    Code examples
                                </Check>
                            </fieldset>
                            <fieldset>
                                <legend>Advanced</legend>
                                <Check checked={options.regex} onChange={(regex) => change({ regex })}>
                                    Regular expression
                                </Check>
                            </fieldset>
                        </div>
                    </Tag>
                )}
                {search.loading > 0 && (
                    <p className="search-note">
                        Loading lessons… {search.total - search.loading} of {search.total}
                    </p>
                )}
                {search.failed > 0 && <p className="search-note">Some files didn't load, so matches may be missing.</p>}
            </div>
        </Tag>
    );
}
