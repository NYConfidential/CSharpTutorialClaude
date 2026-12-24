import { useAppSelector } from "../../app/hooks";
import type { ContentNode } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { buildDeclarationPrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { CodePanel } from "./CodePanel";
import { comeBack, forgetVisit, onTypeVisit, topicTypes, typeAnchorId, type TypeVisit } from "./topicTypes";
import { useEffect, useMemo, useState } from "react";

/** The types a topic is about to use, open on arrival so the reader sees them first. */
export function TopicTypes({ topic }: { topic: ContentNode }) {
    const promptContext = usePromptContext(topic.id);
    const navigationCount = useAppSelector((state) => state.curriculum.navigationCount);
    const [visit, setVisit] = useState<TypeVisit | null>(null);
    const types = useMemo(() => topicTypes(topic), [topic]);

    useEffect(() => {
        onTypeVisit(setVisit);
        return () => onTypeVisit(() => {});
    }, []);

    // A pick from the menu, or leaving the page, drops the way back.
    useEffect(() => forgetVisit, [navigationCount]);

    if (types.length === 0) {
        return null;
    }

    return (
        <details className="topic-types" open>
            <summary>
                Types in this topic <span className="muted">({types.length})</span>
            </summary>
            {types.map((declaration) => {
                const anchorId = typeAnchorId(topic.id, declaration);
                const visited = visit?.anchorId === anchorId;

                return (
                    <div key={anchorId} id={anchorId} className={`topic-type${visited ? " visited" : ""}`}>
                        {visited && (
                            <button type="button" className="button primary topic-type-back" onClick={comeBack}>
                                <span aria-hidden="true">↩</span> Back to {levelLabel(visit.from)}
                            </button>
                        )}
                        <CodePanel
                            example={{ title: declaration.type, language: declaration.language, code: declaration.code }}
                            label={
                                declaration.namespace
                                    ? `Declaration in the ${declaration.namespace} namespace`
                                    : "Compiler-generated declaration"
                            }
                            discuss={(mode) => buildDeclarationPrompt(mode, promptContext.crumbs, declaration)}
                            discussKind="declaration"
                        />
                    </div>
                );
            })}
        </details>
    );
}
