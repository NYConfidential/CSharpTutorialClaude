import "./options.css";
import { Dialog } from "../../components/Dialog";
import { Tag } from "../../components/Tag";
import { SAMPLE_ID, stopIfSpeaking } from "../narration/speech";
import type { FontScopeId } from "../settings/fontSettingsSlice";
import { ApplyConfirmDialog, SetDefaultConfirmDialog } from "./ApplyConfirmDialog";
import { FontDefaultsButtons, FontSettingsPanel, type OptionsTab } from "./FontSettingsPanel";
import { useEffect, useState } from "react";

interface OptionsDialogProps {
    open: boolean;
    /** The tab showing when the window first loads. */
    initialTab: OptionsTab;
    onClose: () => void;
}

export function OptionsDialog({ open, initialTab, onClose }: OptionsDialogProps) {
    const [active, setActive] = useState<OptionsTab>(initialTab);
    const [confirming, setConfirming] = useState(false);
    const [defaulting, setDefaulting] = useState<FontScopeId | null>(null);

    // A voice sample doesn't outlast the window.
    useEffect(() => {
        if (!open) {
            stopIfSpeaking(SAMPLE_ID);
        }
    }, [open]);

    return (
        <Tag name="OptionsDialog">
            <>
                <Dialog
                    open={open}
                    title="Options"
                    onClose={onClose}
                    floating
                    className="options"
                    footer={
                        <FontDefaultsButtons
                            tab={active}
                            onSetDefault={setDefaulting}
                            onApply={() => setConfirming(true)}
                            onClose={onClose}
                        />
                    }
                >
                    <FontSettingsPanel active={active} onActiveChange={setActive} />
                </Dialog>
                <ApplyConfirmDialog open={open && confirming} onClose={() => setConfirming(false)} />
                <SetDefaultConfirmDialog tab={open ? defaulting : null} onClose={() => setDefaulting(null)} />
            </>
        </Tag>
    );
}
