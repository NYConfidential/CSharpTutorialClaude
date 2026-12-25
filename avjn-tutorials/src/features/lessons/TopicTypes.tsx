import { useAppSelector } from "../../app/hooks";
import { BackBadge } from "../../components/BackBadge";
import { Tag } from "../../components/Tag";
import type { ContentNode } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { buildDeclarationPrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { CodePanel } from "./CodePanel";
import { scrollToDefinition, scrollToType, stickyLine } from "./stickyType";
import { comeBack, forgetVisit, onTypeVisit, topicTypes, typeAnchorId, typeLabel, type TypeVisit } from "./topicTypes";
import { TypeDescription } from "./TypeDescription";
import { useHeaderHeight } from "./useHeaderHeight";
import { useEffect, useMemo, useState } from "react";

function without(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
    return new Set([...set].filter((other) => other !== id));
}

function toggled(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
    return set.has(id) ? without(set, id) : new Set(set).add(id);
}

/**
 * The types a topic is about to use, listed at the top of its page. The area and each type in it start closed, and a
 * type's link in a subsection opens both. An open type shows its Description and its definition, and the buttons at the
 * bottom of the screen hide or show either one.
 */
export function TopicTypes({ topic }: { topic: ContentNode }) {
    const promptContext = usePromptContext(topic.id);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [visit, setVisit] = useState<TypeVisit | null>(null);
    const [areaOpen, setAreaOpen] = useState(false);
    const [openTypes, setOpenTypes] = useState<ReadonlySet<string>>(new Set());
    /** The types whose Description the reader closed. Closing a type forgets that, so it opens with it again. */
    const [closedAbouts, setClosedAbouts] = useState<ReadonlySet<string>>(new Set());
    /** The types whose definition the reader hid, leaving the rest of the type open. */
    const [closedCodes, setClosedCodes] = useState<ReadonlySet<string>>(new Set());
    const types = useMemo(() => topicTypes(topic), [topic]);
    const listId = `${topic.id}-types`;
    // The header stays at the top of the screen while its area is being read, so jumps inside it stop below it.
    const { ref: sectionRef, headerRef } = useHeaderHeight();
    /** The open types now on screen, which the bar at the bottom is there for. */
    const [onScreen, setOnScreen] = useState<ReadonlySet<string>>(new Set());

    useEffect(() => {
        onTypeVisit((next) => {
            setVisit(next);

            if (next) {
                setAreaOpen(true);
                setOpenTypes((open) => new Set(open).add(next.anchorId));
                // A link shows the type with its description and its code.
                setClosedAbouts((closed) => without(closed, next.anchorId));
                setClosedCodes((closed) => without(closed, next.anchorId));
            }
        });
        return () => onTypeVisit(() => {});
    }, []);

    // A pick from the menu, or leaving the page, drops the way back.
    useEffect(() => forgetVisit, [navigationCount]);

    useEffect(() => {
        const open = areaOpen ? [...openTypes] : [];
        const seen = new Set<string>();

        const observer = new IntersectionObserver((entries) => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting) {
                    seen.add(target.id);
                } else {
                    seen.delete(target.id);
                }
            }

            setOnScreen(new Set(seen));
        });

        for (const anchorId of open) {
            const element = document.getElementById(anchorId);

            if (element) {
                observer.observe(element);
            }
        }

        return () => observer.disconnect();
    }, [areaOpen, openTypes]);

    // The bar's button acts on the open type that fills most of the screen, and names what it will collapse.
    const [target, setTarget] = useState<string | null>(null);

    useEffect(() => {
        const visibleHeight = (anchorId: string) => {
            const box = document.getElementById(anchorId)?.getBoundingClientRect();
            return box ? Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0) : 0;
        };

        function pick() {
            const reading = areaOpen ? [...onScreen].filter((anchorId) => openTypes.has(anchorId)) : [];
            reading.sort((a, b) => visibleHeight(b) - visibleHeight(a));
            setTarget(reading[0] ?? null);

            for (const type of sectionRef.current?.querySelectorAll(".topic-type") ?? []) {
                const box = type.getBoundingClientRect();
                const line = stickyLine(type);
                type.toggleAttribute("data-stuck", areaOpen && openTypes.has(type.id) && box.top < line - 1 && box.bottom > line);
            }
        }

        const frame = window.requestAnimationFrame(pick);
        document.addEventListener("scroll", pick, { capture: true, passive: true });

        return () => {
            window.cancelAnimationFrame(frame);
            document.removeEventListener("scroll", pick, { capture: true });
        };
    }, [areaOpen, openTypes, closedAbouts, closedCodes, onScreen, sectionRef]);

    if (types.length === 0) {
        return null;
    }

    function toggleAbout(anchorId: string) {
        setClosedAbouts((closed) => toggled(closed, anchorId));
    }

    /** Shows the whole of a type again the next time it opens. */
    function forgetHidden(anchorId: string) {
        setClosedAbouts((closed) => without(closed, anchorId));
        setClosedCodes((closed) => without(closed, anchorId));
    }

    /** Hides or shows a type's Description. Hiding it brings the definition to the top. */
    function tapDescription(anchorId: string) {
        const type = document.getElementById(anchorId);
        const hiding = !closedAbouts.has(anchorId);
        toggleAbout(anchorId);

        if (type && hiding) {
            window.requestAnimationFrame(() => scrollToDefinition(type));
        }
    }

    /** A tap on a type's header opens all of it and closes the others, or closes all of it. Either way it is at the top. */
    function tapHeader(anchorId: string) {
        const type = document.getElementById(anchorId);
        const opening = !openTypes.has(anchorId);

        setOpenTypes(new Set(opening ? [anchorId] : [...openTypes].filter((id) => id !== anchorId)));
        forgetHidden(anchorId);

        // After the change is on the page.
        if (type) {
            window.requestAnimationFrame(() => scrollToType(type, opening));
        }
    }

    const anchorIds = types.map((declaration) => typeAnchorId(topic.id, declaration));
    const allOpen = areaOpen && anchorIds.every((anchorId) => openTypes.has(anchorId));
    // The target is picked a moment late, so a type closed since then is left out here.
    const reading = areaOpen && target !== null && openTypes.has(target) ? target : null;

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
            setClosedCodes(new Set());
        }
    }

    /**
     * Hides or shows one part of the open type being read, and nothing else. A reader who had scrolled into the type is
     * taken to what is left of it.
     */
    function togglePart(part: "description" | "definition") {
        const type = reading ? document.getElementById(reading) : null;

        if (!reading || !type) {
            return;
        }

        const scrolledInto = type.hasAttribute("data-stuck");
        const closed = part === "description" ? closedAbouts : closedCodes;
        const setClosed = part === "description" ? setClosedAbouts : setClosedCodes;
        const hiding = !closed.has(reading);
        setClosed(toggled(closed, reading));

        if (scrolledInto) {
            const toDefinition = hiding === (part === "description");
            window.requestAnimationFrame(() => (toDefinition ? scrollToDefinition(type) : scrollToType(type, true)));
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
                                <div
                                    id={anchorId}
                                    className={`topic-type${visited ? " visited" : ""}${
                                        closedCodes.has(anchorId) ? " no-code" : ""
                                    }`}
                                >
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
                {(visit || reading) && (
                    <Tag name="Bar">
                        <div className="topic-type-bar">
                            <div className="topic-type-bar-row">
                                {visit && (
                                    <Tag name="BackButton">
                                        <BackBadge to={levelLabel(visit.from)} onClick={comeBack} />
                                    </Tag>
                                )}
                                {reading && (
                                    <>
                                        <Tag name="DescriptionButton">
                                            <button
                                                type="button"
                                                className="button primary"
                                                onClick={() => togglePart("description")}
                                            >
                                                {closedAbouts.has(reading) ? "Show" : "Hide"} description
                                            </button>
                                        </Tag>
                                        <Tag name="CodeButton">
                                            <button
                                                type="button"
                                                className="button primary"
                                                onClick={() => togglePart("definition")}
                                            >
                                                {closedCodes.has(reading) ? "Show" : "Hide"} code
                                            </button>
                                        </Tag>
                                    </>
                                )}
                            </div>
                        </div>
                    </Tag>
                )}
            </section>
        </Tag>
    );
}
