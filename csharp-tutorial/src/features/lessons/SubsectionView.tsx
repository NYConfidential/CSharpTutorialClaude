import { tutorial } from "../../app/tutorials";
import type { SubsectionNode } from "../../types/lesson";
import { useHasTopicPractice } from "../assessments/hasTopicPractice";
import { SectionPractice } from "../assessments/SectionPractice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { exampleAnchorId } from "../discuss/deepLinks";
import { buildExamplePrompt, buildExercisePrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { ListenButton } from "../narration/ListenButton";
import { canSpeak } from "../narration/speech";
import { Quiz } from "../quiz/Quiz";
import { BackToTop } from "./BackToTop";
import { CodePanel } from "./CodePanel";
import { RichText } from "./RichText";
import { SkipButton } from "./SkipButton";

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

    return (
        <article className="subsection" id={node.id}>
            <header>
                <h4>
                    <LevelLabel id={node.id} reveal /> {node.title}
                </h4>
                {(node.basic || listen) && (
                    <div className="subsection-tags">
                        {node.basic && <SkipButton id={node.id} onPick={onPick} />}
                        {listen && <ListenButton node={node} />}
                    </div>
                )}
                <SectionPractice id={node.id} />
            </header>

            {hasContent ? (
                <div className="explanation">
                    <RichText text={node.explanation} />
                </div>
            ) : (
                <p className="muted">Content coming soon.</p>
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
            <BackToTop id={node.id} />
        </article>
    );
}
