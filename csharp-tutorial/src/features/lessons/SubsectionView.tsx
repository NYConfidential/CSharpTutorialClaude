import { useAppDispatch, useAppSelector } from "../../app/hooks";
import type { SubsectionNode } from "../../types/lesson";
import { LevelLabel } from "../curriculum/LevelLabel";
import { completionToggled } from "../progress/progressSlice";
import { Quiz } from "../quiz/Quiz";
import { CodePanel } from "./CodePanel";

interface Props {
    node: SubsectionNode;
}

export function SubsectionView({ node }: Props) {
    const dispatch = useAppDispatch();
    const done = useAppSelector((state) => Boolean(state.progress.completed[node.id]));
    const hasContent = node.explanation.trim().length > 0;

    return (
        <article className="subsection" id={node.id}>
            <header>
                <h5>
                    <LevelLabel id={node.id} /> {node.title}
                </h5>
                <label className="choice done-toggle">
                    <input type="checkbox" checked={done} onChange={() => dispatch(completionToggled(node.id))} />
                    <span>Done</span>
                </label>
            </header>

            {hasContent ? <p className="explanation">{node.explanation}</p> : <p className="muted">Content coming soon.</p>}

            {node.codeExamples.map((example, i) => (
                <CodePanel key={example.title} example={example} label={`Example ${i + 1}`} />
            ))}

            {node.pitfalls.length > 0 && (
                <section>
                    <h6>Pitfalls</h6>
                    <ul>
                        {node.pitfalls.map((pitfall) => (
                            <li key={pitfall}>{pitfall}</li>
                        ))}
                    </ul>
                </section>
            )}

            {node.exercise.prompt && (
                <section>
                    <h6>Exercise</h6>
                    <p>{node.exercise.prompt}</p>
                    {node.exercise.starterCode && (
                        <CodePanel
                            label="Exercise starter"
                            example={{
                                title: "",
                                language: "csharp",
                                code: node.exercise.starterCode,
                            }}
                        />
                    )}
                </section>
            )}

            {node.quiz.length > 0 && <Quiz questions={node.quiz} />}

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
        </article>
    );
}
