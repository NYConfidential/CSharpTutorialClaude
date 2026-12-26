import "./options.css";
import { Dialog } from "../../components/Dialog";
import { Tag } from "../../components/Tag";
import { InstructionsPanel } from "./InstructionsPanel";
import { UpdateHistoryPanel } from "./UpdateHistoryPanel";
import { type Viewer, VIEWER_TITLES } from "./viewers";

/** The instructions or the update history in a window of their own, over whatever is showing. Null closes it. */
export function ViewerDialog({ viewer, onClose }: { viewer: Viewer | null; onClose: () => void }) {
    return (
        <Tag name="ViewerDialog">
            <Dialog
                open={viewer !== null}
                title={viewer ? VIEWER_TITLES[viewer] : ""}
                className="options"
                onClose={onClose}
                footer={
                    <button type="button" className="reset-button footer-push" onClick={onClose}>
                        Close
                    </button>
                }
            >
                {viewer === "instructions" && <InstructionsPanel />}
                {viewer === "history" && <UpdateHistoryPanel />}
            </Dialog>
        </Tag>
    );
}
