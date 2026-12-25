import { tutorial } from "../../app/tutorials";
import { breakable } from "../../components/breakable";
import { Tag } from "../../components/Tag";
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
import { richText } from "./RichText";
import { SkipButton } from "./SkipButton";
import { visitType } from "./topicTypes";
import { typeMentions } from "./typeMentions";
import { useHeaderHeight } from "./useHeaderHeight";
import { useStuckTitle } from "./useStuckTitle";
import type { ReactNode } from "react";

interface Props {
    /** The topic and section that end with this subsection. */
    ends: string[];
    node: SubsectionNode;
    /** The topic's types, listed at the top of its page. */
    topicTypes: TypeDeclaration[];
    /** Called after a pick, as for a pick in the contents menu. */
    onPick: () => void;
}

export function SubsectionView({ node, topicTypes, onPick, ends }: Props) {
    const hasContent = node.explanation.trim().length > 0;
    const listen = hasContent && canSpeak;
    const practice = useHasTopicPractice(node.id);
    const promptContext = usePromptContext(node.id);
    const { ref, headerRef } = useHeaderHeight();
    const titleRef = useStuckTitle(headerRef);

    const types = node.declarations ?? [];

    /** A type's name as a link to its declaration at the top of the page. */
    function typeLink(declaration: TypeDeclaration, text: string, key: string | number, member?: string) {
        return (
            <Tag key={key} name="TypeLink">
                <button
                    type="button"
                    className="type-link"
                    onClick={(event) => visitType(declaration, node.id, event.currentTarget, member)}
                >
                    {breakable(text)}
                </button>
            </Tag>
        );
    }

    // Each type, and each member, is linked where this subsection first names it.
    const linked = new Set<TypeDeclaration>();
    const linkedMembers = new Set<string>();

    // What a method named without its type is resolved by.
    const context = {
        titles: [promptContext.crumbs.at(-2), node.title].join("\n"),
        code: [...node.codeExamples.map((example) => example.code), node.exercise.starterCode].join("\n"),
        prose: [node.explanation, ...node.pitfalls, node.exercise.prompt].join("\n"),
        declared: types.map((declaration) => declaration.type),
    };

    /** A run of prose with type names and cross-references as links. */
    function prose(text: string, bold = false, block = text): ReactNode {
        const pieces: ReactNode[] = [];
        let end = 0;

        for (const mention of typeMentions(text, topicTypes, linked, linkedMembers, { ...context, bold, block })) {
            // What is written straight after a name, such as a comma or ".Count", stays on its line.
            const tail = /^[^\s*]{0,12}(?=\s|$)/.exec(text.slice(mention.end))?.[0] ?? "";
            const name = text.slice(mention.start, mention.end);
            const link = typeLink(mention.declaration, name, mention.start, mention.member);
            pieces.push(<RefText key={end} text={text.slice(end, mention.start)} />);
            pieces.push(
                tail ? (
                    <span key={`${mention.start}-tail`} className="type-link-run">
                        {link}
                        {tail}
                    </span>
                ) : (
                    link
                ),
            );
            end = mention.end + tail.length;
        }

        pieces.push(<RefText key={end + 1} text={text.slice(end)} />);
        return pieces;
    }

    // Read in the order shown: the explanation, then the pitfalls, then the exercise.
    const explanation = hasContent ? richText(node.explanation, prose) : null;
    const pitfalls = node.pitfalls.map((pitfall) => <li key={pitfall}>{prose(pitfall)}</li>);
    const exercise = node.exercise.prompt ? prose(node.exercise.prompt) : null;

    return (
        <Tag name="SubsectionView">
            <article className="subsection" id={node.id} ref={ref}>
                <Tag name="Header">
                    <header ref={headerRef}>
                        <LevelLabel id={node.id} reveal />
                        <Tag name="Heading">
                            <h4>
                                <Tag name="TitleButton">
                                    <button
                                        type="button"
                                        className="subsection-title"
                                        title="Back to the top of this subsection"
                                        onClick={() => ref.current?.scrollIntoView({ block: "start" })}
                                    >
                                        <span className="subsection-title-text" ref={titleRef}>
                                            {breakable(node.title)}
                                        </span>
                                    </button>
                                </Tag>
                            </h4>
                        </Tag>
                        {hasContent && (
                            <Tag name="Controls">
                                <div className="subsection-actions">
                                    <DiscussWithClaude
                                        kind="subsection"
                                        subject={levelLabel(node.id)}
                                        modes={SUBSECTION_MODES}
                                        build={(mode) => buildSubsectionPrompt(mode, promptContext.crumbs)}
                                    />
                                    {listen && <ListenButton node={node} />}
                                </div>
                            </Tag>
                        )}
                    </header>
                </Tag>

                <SkipButton id={node.id} onPick={onPick} />

                {hasContent ? (
                    <Tag name="Explanation">
                        <div className="explanation">{explanation}</div>
                    </Tag>
                ) : (
                    <p className="muted">Content coming soon.</p>
                )}

                {types.length > 0 && (
                    <Tag name="TypeRefs">
                        <p className="type-refs">
                            <span>Types:</span>
                            {types.map((declaration) => typeLink(declaration, declaration.type, declaration.code))}
                        </p>
                    </Tag>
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
                    <Tag name="Pitfalls">
                        <section>
                            <h5>Pitfalls</h5>
                            <ul>{pitfalls}</ul>
                        </section>
                    </Tag>
                )}

                {node.exercise.prompt && (
                    <CodePanel
                        label="Exercise"
                        example={{ title: "", language: tutorial.codeLanguage, code: node.exercise.starterCode }}
                        description={exercise}
                        showBox={{ id: node.id, kind: "exercise" }}
                        discuss={(mode) => buildExercisePrompt(mode, node.exercise)}
                    />
                )}

                {/* A module with a quiz for each topic has no quick ones under its subsections. */}
                {node.quiz.length > 0 && !practice && <Quiz questions={node.quiz} promptContext={promptContext} />}

                {node.sources.length > 0 && (
                    <Tag name="Sources">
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
                    </Tag>
                )}
                <Tag name="End">
                    <div className="subsection-end">
                        <SectionPractice id={node.id} />
                        {ends.length ? (
                            <div className="back-row">
                                {[...ends, node.id].map((id) => (
                                    <BackToTop key={id} id={id} />
                                ))}
                            </div>
                        ) : (
                            <BackToTop id={node.id} />
                        )}
                    </div>
                </Tag>
            </article>
        </Tag>
    );
}
