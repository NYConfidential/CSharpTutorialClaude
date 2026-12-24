import { tutorial } from "../../app/tutorials";
import type { SubsectionNode } from "../../types/lesson";
import { useHasTopicPractice } from "../assessments/hasTopicPractice";
import { SectionPractice } from "../assessments/SectionPractice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { levelLabel } from "../curriculum/levelLabels";
import { exampleAnchorId } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import {
    buildDeclarationPrompt,
    buildExamplePrompt,
    buildExercisePrompt,
    buildSubsectionPrompt,
    SUBSECTION_MODES,
} from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { ListenButton } from "../narration/ListenButton";
import { canSpeak } from "../narration/speech";
import { Quiz } from "../quiz/Quiz";
import { BackToTop } from "./BackToTop";
import { CodePanel } from "./CodePanel";
import { RichText } from "./RichText";
import { SkipButton } from "./SkipButton";
import { PREVIEW_TOPIC, PROSE_TYPES, visitType } from "./topicTypes";
import { useHeaderHeight } from "./useHeaderHeight";

interface Props {
    node: SubsectionNode;
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

export function SubsectionView({ node, onPick }: Props) {
    const hasContent = node.explanation.trim().length > 0;
    const listen = hasContent && canSpeak;
    const practice = useHasTopicPractice(node.id);
    const promptContext = usePromptContext(node.id);
    const { ref, headerRef } = useHeaderHeight();

    const shared = node.id.startsWith(`${PREVIEW_TOPIC}.`);

    function typeLink(type: string, text: string, key?: number) {
        return (
            <button
                key={key ?? type}
                type="button"
                className="type-link"
                onClick={(event) => visitType(type, node.id, event.currentTarget)}
            >
                {text}
            </button>
        );
    }

    return (
        <article className="subsection" id={node.id} ref={ref}>
            {/* Stays at the top of the view while this subsection is read, so it holds only what is wanted all along. */}
            <header ref={headerRef}>
                <h4>
                    <LevelLabel id={node.id} reveal />
                    <button
                        type="button"
                        className="subsection-title"
                        title="Back to the top of this subsection"
                        onClick={() => ref.current?.scrollIntoView({ block: "start" })}
                    >
                        {node.title}
                    </button>
                </h4>
                {hasContent && (
                    <div className="subsection-controls">
                        <DiscussWithClaude
                            kind="subsection"
                            subject={levelLabel(node.id)}
                            modes={SUBSECTION_MODES}
                            build={(mode) => buildSubsectionPrompt(mode, promptContext.crumbs)}
                        />
                        {listen && <ListenButton node={node} />}
                    </div>
                )}
            </header>

            <SkipButton id={node.id} onPick={onPick} />

            {hasContent ? (
                <div className="explanation">
                    <RichText
                        text={node.explanation}
                        link={(bold, key) => (shared && PROSE_TYPES[bold] ? typeLink(PROSE_TYPES[bold], bold, key) : null)}
                    />
                </div>
            ) : (
                <p className="muted">Content coming soon.</p>
            )}

            {shared && node.declarations && (
                <p className="type-refs">
                    <span>Types:</span>
                    {node.declarations.map((declaration) => typeLink(declaration.type, declaration.type, undefined))}
                </p>
            )}

            {!shared &&
                node.declarations?.map((declaration, i) => (
                    <CodePanel
                        key={declaration.code}
                        example={{ title: declaration.type, language: declaration.language, code: declaration.code }}
                        label={
                            declaration.namespace
                                ? `Declaration in the ${declaration.namespace} namespace`
                                : "Compiler-generated declaration"
                        }
                        anchorId={`${node.id}-declaration-${i + 1}`}
                        discuss={(mode) => buildDeclarationPrompt(mode, promptContext.crumbs, declaration)}
                        discussKind="declaration"
                    />
                ))}

            {node.codeExamples.map((example, i) => {
                return (
                    <CodePanel
                        key={example.title}
                        example={example}
                        label={`Example ${i + 1}`}
                        anchorId={exampleAnchorId(node.id, i + 1)}
                        showBox={{ id: exampleAnchorId(node.id, i + 1), kind: "example" }}
                        discuss={(mode) => buildExamplePrompt(mode, example)}
                    />
                );
            })}

            {node.pitfalls.length > 0 && (
                <section>
                    <h5>Pitfalls</h5>
                    <ul>
                        {node.pitfalls.map((pitfall) => (
                            <li key={pitfall}>{pitfall}</li>
                        ))}
                    </ul>
                </section>
            )}

            {node.exercise.prompt && (
                <CodePanel
                    label="Exercise"
                    example={{ title: "", language: tutorial.codeLanguage, code: node.exercise.starterCode }}
                    description={node.exercise.prompt}
                    showBox={{ id: node.id, kind: "exercise" }}
                    discuss={(mode) => buildExercisePrompt(mode, node.exercise)}
                />
            )}

            {/* A module with a quiz for each topic has no quick ones under its subsections. */}
            {node.quiz.length > 0 && !practice && <Quiz questions={node.quiz} promptContext={promptContext} />}

            {node.sources.length > 0 && (
                <footer className="sources">
                    Sources:{" "}
                    {node.sources.map((source, i) => (
                        <span key={source.url}>
                            {i > 0 && ", "}
                            <a href={source.url} target="_blank" rel="noreferrer">
                                {source.name}
                            </a>{" "}
                            ({source.license})
                        </span>
                    ))}
                </footer>
            )}
            <div className="subsection-end">
                <SectionPractice id={node.id} />
                <BackToTop id={node.id} />
            </div>
        </article>
    );
}
