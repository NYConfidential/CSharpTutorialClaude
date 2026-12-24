import { Dialog } from "../../components/Dialog";
import { Tag } from "../../components/Tag";
import { SAMPLE_ID, stopIfSpeaking } from "../narration/speech";
import { FontDefaultsButtons, FontSettingsPanel, type OptionsTab } from "./FontSettingsPanel";
import { useEffect, useState } from "react";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    const [active, setActive] = useState<OptionsTab>("app");

    // A voice sample doesn't outlast the window.
    useEffect(() => {
        if (!open) {
            stopIfSpeaking(SAMPLE_ID);
        }
    }, [open]);

    return (
        <Tag name="OptionsDialog">
            <Dialog
                open={open}
                title="Options"
                onClose={onClose}
                floating
                footer={<FontDefaultsButtons tab={active} onClose={onClose} />}
            >
                <FontSettingsPanel active={active} onActiveChange={setActive} />
            </Dialog>
        </Tag>
    );
}
