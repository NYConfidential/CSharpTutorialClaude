import { Tag } from "../../components/Tag";

interface Props {
    useApi: boolean;
    onChange: (useApi: boolean) => void;
}

/** The front page's choice of where the list of tutorials comes from. */
export function SourceSwitch({ useApi, onChange }: Props) {
    return (
        <Tag name="SourceSwitch">
            <div className="source-switch" role="group" aria-label="Where the list comes from">
                <button type="button" aria-pressed={useApi} onClick={() => onChange(true)}>
                    API
                </button>
                <button type="button" aria-pressed={!useApi} onClick={() => onChange(false)}>
                    Static
                </button>
            </div>
        </Tag>
    );
}
