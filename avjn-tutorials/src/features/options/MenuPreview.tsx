import { Tag } from "../../components/Tag";
import { LevelLabel } from "../curriculum/LevelLabel";

interface Row {
    id: string;
    level: string;
    title: string;
    children?: Row[];
}

/** One branch down to the subsections, with a second row where a guide line has to run past one. */
const SAMPLE: Row = {
    id: "13",
    level: "module",
    title: "Methods and classes",
    children: [
        {
            id: "13.1",
            level: "lesson",
            title: "Variables and types",
            children: [
                {
                    id: "13.1.1",
                    level: "topic",
                    title: "Value types",
                    children: [
                        {
                            id: "13.1.1.1",
                            level: "section",
                            title: "Declaring",
                            children: [
                                { id: "13.1.1.1.1", level: "subsection", title: "Numbers" },
                                { id: "13.1.1.1.2", level: "subsection", title: "Text" },
                            ],
                        },
                    ],
                },
            ],
        },
        { id: "13.2", level: "lesson", title: "Methods", children: [] },
    ],
};

function SampleRow({ row }: { row: Row }) {
    const open = Boolean(row.children?.length);

    return (
        // The guide lines and the arrows come from the menu's own styles, which read these attributes.
        <li role="treeitem" className={`tree-item tree-${row.level}`} aria-expanded={row.children ? open : undefined}>
            <div className="tree-row">
                <span className={`tree-toggle${row.children ? (open ? " open" : "") : " leaf"}`} />
                <LevelLabel id={row.id} />
                <span className="tree-title">{row.title}</span>
            </div>
            {open && (
                <ul role="group">
                    {row.children!.map((child) => (
                        <SampleRow key={child.id} row={child} />
                    ))}
                </ul>
            )}
        </li>
    );
}

/** A small copy of the contents menu, with its font, weight, badges, lines and row spacing. It is only to look at. */
export function MenuPreview() {
    return (
        <Tag name="MenuPreview">
            <div className="font-preview menu-preview" role="img" aria-label="Menu preview">
                <div className="curriculum-tree" inert>
                    <ul>
                        <SampleRow row={SAMPLE} />
                    </ul>
                </div>
            </div>
        </Tag>
    );
}
