import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { CurriculumModule } from "../../types/curriculum";
import { fetchAssessmentFile } from "../assessments/assessmentsSlice";
import type { MenuItem } from "../curriculum/menuTree";
import { fetchModuleContent } from "../lessons/lessonsSlice";
import { findHits, type Hit } from "./findHits";
import { buildMatcher, type Matcher } from "./matcher";
import { indexPassages } from "./searchIndex";
import { useEffect, useMemo, useState } from "react";

/** How long typing has to pause before the menu follows it. */
const TYPING_MS = 200;

export interface MenuSearch {
    /** Whether there is something to search for, so the menu shows the matches. */
    active: boolean;
    /** Changes with every new search. */
    key: string;
    matcher: Matcher | null;
    hits: Hit[];
    byId: Map<string, Hit>;
    /** The hit that Next and Previous have reached. */
    index: number;
    /** Goes up on every Next and Previous, so the menu brings the hit into view again. */
    moves: number;
    step: (by: 1 | -1) => void;
    /** Files still on their way, and how many there are in all. */
    loading: number;
    total: number;
    failed: number;
    error: string | null;
}

export function useMenuSearch(items: MenuItem[], modules: CurriculumModule[]): MenuSearch {
    const dispatch = useAppDispatch();
    const open = useAppSelector((state) => state.search.open);
    const typed = useAppSelector((state) => state.search.query);
    const options = useAppSelector((state) => state.search.options);
    const content = useAppSelector((state) => state.lessons.byModuleId);
    const files = useAppSelector((state) => state.assessments.byFile);
    const [query, setQuery] = useState(typed);

    useEffect(() => {
        const timer = window.setTimeout(() => setQuery(typed), typed.trim() ? TYPING_MS : 0);
        return () => window.clearTimeout(timer);
    }, [typed]);

    // The menu lists sections and subsections only once their module has loaded, so a search loads them all.
    const { quizzes, interview } = options.areas;

    const wanted = useMemo(
        () =>
            modules.flatMap((module) =>
                [quizzes ? module.quizFile : null, interview ? module.interviewFile : null].filter((file) => file != null),
            ),
        [modules, quizzes, interview],
    );

    useEffect(() => {
        if (open) {
            modules.forEach((module) => dispatch(fetchModuleContent(module)));
            wanted.forEach((file) => dispatch(fetchAssessmentFile(file)));
        }
    }, [dispatch, open, modules, wanted]);

    const entries = [
        ...modules.filter((module) => module.contentFile !== null).map((module) => content[module.id]),
        ...wanted.map((file) => files[file]),
    ];

    const total = entries.length;
    const failed = entries.filter((entry) => entry?.status === "failed").length;
    const loading = entries.filter((entry) => entry?.status !== "succeeded").length - failed;

    const { matcher, error } = useMemo(() => {
        try {
            return { matcher: open ? buildMatcher(query, options) : null, error: null };
        } catch {
            return { matcher: null, error: "That isn't a valid regular expression yet." };
        }
    }, [open, query, options]);

    const hits = useMemo(
        () => (matcher ? findHits(items, indexPassages(items, { content, files }), matcher, options) : []),
        [matcher, items, content, files, options],
    );

    const byId = useMemo(() => new Map(hits.map((hit) => [hit.id, hit])), [hits]);

    const key = matcher ? `${query.trim()}|${JSON.stringify(options)}` : "";
    const [position, setPosition] = useState({ key, index: 0, moves: 0 });

    if (position.key !== key) {
        setPosition({ key, index: 0, moves: 0 });
    }

    function step(by: 1 | -1) {
        if (hits.length) {
            setPosition((at) => ({ key, index: (at.index + by + hits.length) % hits.length, moves: at.moves + 1 }));
        }
    }

    return {
        active: matcher !== null,
        key,
        matcher,
        hits,
        byId,
        index: Math.min(position.index, Math.max(0, hits.length - 1)),
        moves: position.moves,
        step,
        loading,
        total,
        failed,
        error,
    };
}
