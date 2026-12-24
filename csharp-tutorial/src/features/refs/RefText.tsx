import "./refs.css";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { CurriculumModule } from "../../types/curriculum";
import { menuLeft, nodeSelected } from "../curriculum/curriculumSlice";
import { levelLabel } from "../curriculum/levelLabels";
import { STACKED_QUERY } from "../layout/useSidebarWidth";
import { followReference } from "../navigation/history";
import { badgePath, parseRefs, type Reference } from "./parseRefs";
import type { MouseEvent } from "react";

interface Destination {
    id: string;
    title: string;
}

/**
 * Where a reference leads; null when the outline has no such place, or its module isn't written yet. A module has no
 * page of its own, so it leads to its first lesson. A section or subsection is checked only as far as its topic, which
 * is all the outline holds; npm run validate:content checks the rest.
 */
function destinationOf(modules: CurriculumModule[], id: string): Destination | null {
    const [moduleId, lessonNo, topicNo] = id.split(".");
    const module = modules.find((m) => m.id === moduleId);

    if (!module || !module.contentFile || module.outlineOnly) {
        return null;
    }

    if (lessonNo === undefined) {
        const first = module.lessons[0];
        return first ? { id: first.id, title: module.title } : null;
    }

    const lesson = module.lessons.find((l) => l.id === `${moduleId}.${lessonNo}`);

    if (!lesson || topicNo === undefined) {
        return lesson ? { id, title: lesson.title } : null;
    }

    const topic = lesson.topics.find((t) => t.id === `${moduleId}.${lessonNo}.${topicNo}`);
    return topic ? { id, title: topic.title } : null;
}

/** What "Back to …" calls the place a link was followed from. */
function placeOf(link: HTMLElement, pageId: string | null): string {
    if (link.closest(".practice-panel")) {
        return link.closest(".interview-card") ? "Interview Questions" : "Quiz";
    }

    const id = link.closest(".subsection")?.id ?? pageId;

    if (id) {
        return levelLabel(id);
    }

    return link.closest(".assessment-interview") ? "Interview Questions" : "Quizzes";
}

function RefLink({ reference, to }: { reference: Reference; to: Destination }) {
    const dispatch = useAppDispatch();
    const pageId = useAppSelector((state) => (state.curriculum.selectedAssessment ? null : state.curriculum.selectedPageId));

    function follow(event: MouseEvent<HTMLAnchorElement>) {
        // A click that asks for a new tab or window is the browser's.
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
            return;
        }

        event.preventDefault();
        const link = event.currentTarget;

        followReference(to.id, placeOf(link, pageId), link, () => {
            dispatch(nodeSelected(to.id));

            // On phones the menu may sit above the page; hide it, as a pick does.
            if (window.matchMedia(STACKED_QUERY).matches) {
                dispatch(menuLeft());
            }
        });
    }

    return (
        <Tag name="RefLink">
            <a className="ref-link" href={`#/${to.id}`} title={`${badgePath(reference.id)}: ${to.title}`} onClick={follow}>
                {reference.text}
            </a>
        </Tag>
    );
}

/** A run of prose with its cross-references as links. */
export function RefText({ text }: { text: string }) {
    const modules = useAppSelector((state) => state.curriculum.data?.modules);

    return parseRefs(text).map((piece, i) => {
        if (typeof piece === "string") {
            return piece;
        }

        const to = modules && destinationOf(modules, piece.id);
        return to ? <RefLink key={i} reference={piece} to={to} /> : piece.text;
    });
}
