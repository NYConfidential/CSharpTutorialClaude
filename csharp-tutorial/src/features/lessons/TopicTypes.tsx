import { useAppSelector } from "../../app/hooks";
import type { ContentNode } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { buildDeclarationPrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { CodePanel } from "./CodePanel";
import { comeBack, forgetVisit, onTypeVisit, topicTypes, typeAnchorId, typeLabel, type TypeVisit } from "./topicTypes";
import { useEffect, useMemo, useState } from "react";

/**
 * The types a topic is about to use, listed at the top of its page. The area and each type in it start closed, and a
 * type's link in a subsection opens both.
 */
export function TopicTypes({ topic }: { topic: ContentNode }) {
    const promptContext = usePromptContext(topic.id);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [visit, setVisit] = useState<TypeVisit | null>(null);
    const [areaOpen, setAreaOpen] = useState(false);
    const [openTypes, setOpenTypes] = useState<ReadonlySet<string>>(new Set());
    const types = useMemo(() => topicTypes(topic), [topic]);
    const listId = `${topic.id}-types`;

    useEffect(() => {
        onTypeVisit((next) => {
            setVisit(next);

            if (next) {
                setAreaOpen(true);
                setOpenTypes((open) => new Set(open).add(next.anchorId));
            }
        });
        return () => onTypeVisit(() => {});
    }, []);

    // A pick from the menu, or leaving the page, drops the way back.
    useEffect(() => forgetVisit, [navigationCount]);

    if (types.length === 0) {
        return null;
    }

    function toggleType(anchorId: string) {
        setOpenTypes((open) => {
            const next = new Set(open);

            if (!next.delete(anchorId)) {
                next.add(anchorId);
            }

            return next;
        });
    }

    return (
        <section className="topic-types">
            <button
                type="button"
                className="topic-types-toggle disclosure"
                aria-expanded={areaOpen}
                aria-controls={listId}
                onClick={() => setAreaOpen((open) => !open)}
            >
                Type definitions
            </button>
            <div id={listId} hidden={!areaOpen}>
                {types.map((declaration) => {
                    const anchorId = typeAnchorId(topic.id, declaration);
                    const visited = visit?.anchorId === anchorId;

                    return (
                        <div key={anchorId} id={anchorId} className={`topic-type${visited ? " visited" : ""}`}>
                            <CodePanel
                                example={{ title: declaration.type, language: declaration.language, code: declaration.code }}
                                label={typeLabel(declaration)}
                                discuss={(mode) => buildDeclarationPrompt(mode, promptContext.crumbs, declaration)}
                                discussKind="declaration"
                                collapse={{
                                    open: openTypes.has(anchorId),
                                    contentId: `${anchorId}-code`,
                                    onToggle: () => toggleType(anchorId),
                                }}
                            />
                        </div>
                    );
                })}
            </div>
            {visit && (
                <div className="topic-type-back-bar">
                    <button type="button" className="button primary topic-type-back" onClick={comeBack}>
                        <span aria-hidden="true">↩</span> Back to {levelLabel(visit.from)}
                    </button>
                </div>
            )}
        </section>
    );
}
