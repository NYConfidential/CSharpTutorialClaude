/** TEMPORARY (see log.ts). The freeze log's own part at the bottom of the Options window. */
import { Tag } from "../../components/Tag";
import { CopyButton } from "../options/CopyButton";
import { readLog } from "./log";

export function FreezeLogSection() {
    return (
        <Tag name="FreezeLogSection">
            <section className="freeze-log">
                <h3>Freeze log (temporary)</h3>
                <CopyButton label="Copy freeze log" text={readLog} />
                <p>After a freeze, close the app, open it again, copy this and paste it in the chat.</p>
            </section>
        </Tag>
    );
}
