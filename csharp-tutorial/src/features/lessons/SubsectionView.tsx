import { tutorial } from "../../app/tutorials";
import type { SubsectionNode } from "../../types/lesson";
import { SectionPractice } from "../assessments/SectionPractice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { exampleAnchorId } from "../discuss/deepLinks";
import { buildExamplePrompt } from "../discuss/prompts";
import { usePromptContext } from "../discuss/usePromptContext";
import { Quiz } from "../quiz/Quiz";
import { CodePanel } from "./CodePanel";

interface Props {
    node: SubsectionNode;
}

export function SubsectionView({ node }: Props) {
    const hasContent = node.explanation.trim().length > 0;
    const promptContext = usePromptContext(node.id);

    return (
        <article className="subsection" id={node.id}>
            <header>
                <h4>
                    <LevelLabel id={node.id} reveal /> {node.title}
                </h4>
            </header>

            {hasContent ? <p className="explanation">{node.explanation}</p> : <p className="muted">Content coming soon.</p>}

            {node.codeExamples.map((example, i) => {
                return (
                    <CodePanel
                        key={example.title}
                        example={example}
                        label={`Example ${i + 1}`}
                        anchorId={exampleAnchorId(node.id, i + 1)}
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
                <section>
                    <h5>Exercise</h5>
                    <p>{node.exercise.prompt}</p>
                    {node.exercise.starterCode && (
                        <CodePanel
                            label="Exercise starter"
                            example={{
                                title: "",
                                language: tutorial.codeLanguage,
                                code: node.exercise.starterCode,
                            }}
                        />
                    )}
                </section>
            )}

            {node.quiz.length > 0 && <Quiz questions={node.quiz} promptContext={promptContext} />}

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
            <SectionPractice id={node.id} />
        </article>
    );
}
