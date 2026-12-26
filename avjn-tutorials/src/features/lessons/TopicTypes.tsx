import { useAppSelector } from "../../app/hooks";
import { BackBadge } from "../../components/BackBadge";
import { Tag } from "../../components/Tag";
import type { ContentNode } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { buildDeclarationPrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { CodePanel } from "./CodePanel";
import { scrollPage, scrollToPart, scrollToType, stickyLine, stuckHeight } from "./stickyType";
import { comeBack, forgetVisit, onTypeVisit, topicTypes, typeAnchorId, typeLabel, type TypeVisit } from "./topicTypes";
import { TypeDescription } from "./TypeDescription";
import { useHeaderHeight } from "./useHeaderHeight";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";

function without(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
    return new Set([...set].filter((other) => other !== id));
}

/**
 * The types a topic is about to use, listed at the top of its page. The area and each type in it start closed, and a
 * type's link in a subsection opens both. An open type shows its Description and its definition; the Description's own
 * bar stays under the type's header and closes or opens it, and it closes by itself once scrolled past.
 */
export function TopicTypes({ topic }: { topic: ContentNode }) {
    const promptContext = usePromptContext(topic.id);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [visit, setVisit] = useState<TypeVisit | null>(null);
    const [areaOpen, setAreaOpen] = useState(false);
    const [openTypes, setOpenTypes] = useState<ReadonlySet<string>>(new Set());
    /** The types whose Description the reader closed. Closing a type forgets that, so it opens with it again. */
    const [closedAbouts, setClosedAbouts] = useState<ReadonlySet<string>>(new Set());
    const types = useMemo(() => topicTypes(topic), [topic]);
    const listId = `${topic.id}-types`;
    // The header stays at the top of the screen while its area is being read, so jumps inside it stop below it.
    const { ref: sectionRef, headerRef } = useHeaderHeight();

    useEffect(() => {
        onTypeVisit((next) => {
            setVisit(next);

            if (next) {
                setAreaOpen(true);
                setOpenTypes((open) => new Set(open).add(next.anchorId));
                // A link shows the type with its description and its code.
                setClosedAbouts((closed) => without(closed, next.anchorId));
            }
        });
        return () => onTypeVisit(() => {});
    }, []);

    // A pick from the menu, or leaving the page, drops the way back.
    useEffect(() => forgetVisit, [navigationCount]);

    // A type's header and its Description's bar stick one under the other while the type is read.
    useEffect(() => {
        /** Closes a Description whose text has all gone up under its bar, without moving what is being read. */
        function closeWhenPassed(type: HTMLElement, line: number) {
            const text = type.querySelector<HTMLElement>(".type-description-text");
            const code = type.querySelector("pre.code-island");

            if (!text || !code || text.hidden || type.hasAttribute("data-reopening")) {
                return;
            }

            if (text.getBoundingClientRect().bottom > line + stuckHeight(type)) {
                return;
            }

            const before = code.getBoundingClientRect().top;
            flushSync(() => setClosedAbouts((closed) => new Set(closed).add(type.id)));
            // Most browsers hold the place themselves; this covers one that does not.
            const moved = code.getBoundingClientRect().top - before;

            if (Math.abs(moved) > 1) {
                scrollPage(type, moved);
            }
        }

        function place() {
            for (const type of sectionRef.current?.querySelectorAll<HTMLElement>(".topic-type") ?? []) {
                const caption = type.querySelector("figcaption");
                type.style.setProperty("--caption-height", `${caption?.offsetHeight ?? 0}px`);
                const box = type.getBoundingClientRect();
                const line = stickyLine(type);
                const stuck = areaOpen && openTypes.has(type.id) && box.top < line - 1 && box.bottom > line;
                type.toggleAttribute("data-stuck", stuck);

                if (areaOpen && openTypes.has(type.id)) {
                    closeWhenPassed(type, line);
                }
            }
        }

        const frame = window.requestAnimationFrame(place);
        document.addEventListener("scroll", place, { capture: true, passive: true });
        window.addEventListener("resize", place);

        return () => {
            window.cancelAnimationFrame(frame);
            document.removeEventListener("scroll", place, { capture: true });
            window.removeEventListener("resize", place);
        };
    }, [areaOpen, openTypes, closedAbouts, sectionRef]);

    if (types.length === 0) {
        return null;
    }

    /**
     * Hides or shows a type's Description. Hiding it brings the definition up under the bar; showing it to a reader
     * who has scrolled into the type brings its start there.
     */
    function tapDescription(anchorId: string) {
        const type = document.getElementById(anchorId);
        const hiding = !closedAbouts.has(anchorId);
        const scrolledInto = type?.hasAttribute("data-stuck");

        // Shown again from down in the code, its text is still above the screen until the scroll below.
        if (!hiding && scrolledInto) {
            type?.setAttribute("data-reopening", "");
        }

        setClosedAbouts(hiding ? new Set(closedAbouts).add(anchorId) : without(closedAbouts, anchorId));

        if (type && (hiding || scrolledInto)) {
            const part = hiding ? "pre.code-island" : ".type-description-text";
            window.requestAnimationFrame(() => {
                scrollToPart(type, part);
                type.removeAttribute("data-reopening");
            });
        }
    }

    /** A tap on a type's header opens all of it and closes the others, or closes all of it. Either way it is at the top. */
    function tapHeader(anchorId: string) {
        const type = document.getElementById(anchorId);
        const opening = !openTypes.has(anchorId);

        setOpenTypes(new Set(opening ? [anchorId] : [...openTypes].filter((id) => id !== anchorId)));
        // A type opens with its Description, whatever was hidden in it before.
        setClosedAbouts(without(closedAbouts, anchorId));

        // After the change is on the page.
        if (type) {
            window.requestAnimationFrame(() => scrollToType(type, opening));
        }
    }

    const anchorIds = types.map((declaration) => typeAnchorId(topic.id, declaration));
    const allOpen = areaOpen && anchorIds.every((anchorId) => openTypes.has(anchorId));

    /** Closing from a header that is stuck would leave the reader far down the page, so the area is brought back. */
    function keepInView() {
        const section = sectionRef.current;
        const header = headerRef.current;

        if (section && header && header.getBoundingClientRect().top - section.getBoundingClientRect().top > 1) {
            window.requestAnimationFrame(() => section.scrollIntoView({ block: "start" }));
        }
    }

    function toggleArea() {
        if (areaOpen) {
            keepInView();
        }

        setAreaOpen(!areaOpen);
    }

    function toggleAll() {
        if (allOpen) {
            keepInView();
        }

        setAreaOpen(true);
        setOpenTypes(new Set(allOpen ? [] : anchorIds));

        if (allOpen) {
            setClosedAbouts(new Set());
        }
    }

    return (
        <Tag name="TopicTypes">
            <section className="topic-types" ref={sectionRef}>
                <Tag name="Header">
                    <header className="topic-types-head" ref={headerRef}>
                        <Tag name="ToggleButton">
                            <button
                                type="button"
                                className="topic-types-toggle disclosure"
                                aria-expanded={areaOpen}
                                aria-controls={listId}
                                onClick={toggleArea}
                            >
                                Type definitions
                            </button>
                        </Tag>
                        <Tag name="ExpandAllButton">
                            <button type="button" className="button topic-types-all" onClick={toggleAll}>
                                {allOpen ? "Hide all" : "Expand all"}
                            </button>
                        </Tag>
                    </header>
                </Tag>
                <div id={listId} hidden={!areaOpen}>
                    {types.map((declaration, index) => {
                        const anchorId = anchorIds[index]!;
                        const visited = visit?.anchorId === anchorId;

                        return (
                            <Tag key={anchorId} name="Type">
                                <div id={anchorId} className={`topic-type${visited ? " visited" : ""}`}>
                                    <CodePanel
                                        example={{
                                            title: declaration.type,
                                            language: declaration.language,
                                            code: declaration.code,
                                        }}
                                        label={typeLabel(declaration)}
                                        discuss={(mode) => buildDeclarationPrompt(mode, promptContext.crumbs, declaration)}
                                        discussKind="declaration"
                                        intro={
                                            <TypeDescription
                                                declaration={declaration}
                                                id={`${anchorId}-about`}
                                                open={!closedAbouts.has(anchorId)}
                                                shown={areaOpen && openTypes.has(anchorId)}
                                                onToggle={() => tapDescription(anchorId)}
                                            />
                                        }
                                        collapse={{
                                            open: openTypes.has(anchorId),
                                            contentId: `${anchorId}-code`,
                                            onToggle: () => tapHeader(anchorId),
                                        }}
                                    />
                                </div>
                            </Tag>
                        );
                    })}
                </div>
                {visit && (
                    <Tag name="Bar">
                        <div className="topic-type-bar">
                            <div className="topic-type-bar-row">
                                <Tag name="BackButton">
                                    <BackBadge to={levelLabel(visit.from)} onClick={comeBack} />
                                </Tag>
                            </div>
                        </div>
                    </Tag>
                )}
            </section>
        </Tag>
    );
}
