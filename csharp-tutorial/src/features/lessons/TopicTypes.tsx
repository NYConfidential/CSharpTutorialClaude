import type { ContentNode, TypeDeclaration } from "../../types/lesson";
import { levelLabel } from "../curriculum/levelLabels";
import { buildDeclarationPrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { CodePanel } from "./CodePanel";
import { onTypeVisit, typeAnchorId, type TypeVisit } from "./topicTypes";
import { useEffect, useState } from "react";

function declarationsIn(node: ContentNode): TypeDeclaration[] {
    return node.level === "subsection" ? (node.declarations ?? []) : node.children.flatMap(declarationsIn);
}

/** Each type the topic's subsections declare, once: the fullest of its declarations. */
function topicTypes(topic: ContentNode): TypeDeclaration[] {
    const byName = new Map<string, TypeDeclaration>();

    for (const declaration of declarationsIn(topic)) {
        const seen = byName.get(declaration.type);

        if (!seen || declaration.code.length > seen.code.length) {
            byName.set(declaration.type, declaration);
        }
    }

    return [...byName.values()];
}

export function TopicTypes({ topic }: { topic: ContentNode }) {
    const promptContext = usePromptContext(topic.id);
    const [visit, setVisit] = useState<TypeVisit | null>(null);
    const types = topicTypes(topic);

    useEffect(() => {
        onTypeVisit(setVisit);
        return () => onTypeVisit(() => {});
    }, []);

    return (
        <details className="topic-types" open>
            <summary>
                Types in this topic <span className="muted">({types.length})</span>
            </summary>
            {types.map((declaration) => {
                const anchorId = typeAnchorId(declaration.type);
                const visited = visit?.anchorId === anchorId;

                return (
                    <div key={declaration.type} id={anchorId} className={`topic-type${visited ? " visited" : ""}`}>
                        {visited && (
                            <button type="button" className="button primary topic-type-back" onClick={visit.back}>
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
