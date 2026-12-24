import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Tag } from "../../components/Tag";
import type { CurriculumModule } from "../../types/curriculum";
import { nodeSelected } from "../curriculum/curriculumSlice";
import { LevelLabel } from "../curriculum/LevelLabel";
import { findNode } from "../lessons/lessonsSlice";

interface Props {
    module: CurriculumModule;
    ids: string[];
}

/** "Review:" links that open the lesson, topic, section or subsection a question is about. */
export function RelatedLinks({ module, ids }: Props) {
    const dispatch = useAppDispatch();
    const content = useAppSelector((state) => state.lessons.byModuleId[module.id]?.content ?? null);

    if (ids.length === 0) {
        return null;
    }

    return (
        <Tag name="RelatedLinks">
            <p className="related-links">
                <span className="related-label">Review:</span>
                {ids.map((id) => {
                    const title = (content && findNode(content, id)?.title) ?? id;
                    return (
                        <Tag key={id} name="RelatedLink">
                            <button type="button" className="related-link" onClick={() => dispatch(nodeSelected(id))}>
                                <LevelLabel id={id} variant="path" />
                                <span>{title}</span>
                            </button>
                        </Tag>
                    );
                })}
            </p>
        </Tag>
    );
}
