import { tutorial } from "../../app/tutorials";
import type { SubsectionNode, TypeDeclaration } from "../../types/lesson";
import { useHasTopicPractice } from "../assessments/hasTopicPractice";
import { SectionPractice } from "../assessments/SectionPractice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { levelLabel } from "../curriculum/levelLabels";
import { exampleAnchorId } from "../discuss/deepLinks";
import { DiscussWithClaude } from "../discuss/DiscussWithClaude";
import { buildExamplePrompt, buildExercisePrompt, buildSubsectionPrompt, SUBSECTION_MODES } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { ListenButton } from "../narration/ListenButton";
import { canSpeak } from "../narration/speech";
import { Quiz } from "../quiz/Quiz";
import { RefText } from "../refs/RefText";
import { BackToTop } from "./BackToTop";
import { CodePanel } from "./CodePanel";
import { RichText } from "./RichText";
import { SkipButton } from "./SkipButton";
import { typeNamed, visitType } from "./topicTypes";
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

    const types = node.declarations ?? [];

    /** A type's name as a link to its declaration at the top of the page. */
    function typeLink(declaration: TypeDeclaration, text: string, key: string | number) {
        return (
            <button
                key={key}
                type="button"
                className="type-link"
                onClick={(event) => visitType(declaration, node.id, event.currentTarget)}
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
                        link={(bold, key) => {
                            const named = typeNamed(bold, types);
                            return named ? typeLink(named, bold, key) : null;
                        }}
                    />
                </div>
            ) : (
                <p className="muted">Content coming soon.</p>
            )}

            {types.length > 0 && (
                <p className="type-refs">
                    <span>Types:</span>
                    {types.map((declaration) => typeLink(declaration, declaration.type, declaration.code))}
                </p>
            )}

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
                            <li key={pitfall}>
                                <RefText text={pitfall} />
                            </li>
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
