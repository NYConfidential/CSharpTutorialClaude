import "./options.css";
import { Dialog } from "../../components/Dialog";
import { Tag } from "../../components/Tag";
import { SAMPLE_ID, stopIfSpeaking } from "../narration/speech";
import type { FontScopeId } from "../settings/fontSettingsSlice";
import { ApplyConfirmDialog, SetDefaultConfirmDialog } from "./ApplyConfirmDialog";
import { FontDefaultsButtons, FontSettingsPanel, type OptionsTab } from "./FontSettingsPanel";
import { ViewerDialog } from "./ViewerDialog";
import type { Viewer } from "./viewers";
import { useEffect, useState } from "react";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    const [active, setActive] = useState<OptionsTab>("app");
    const [confirming, setConfirming] = useState(false);
    const [defaulting, setDefaulting] = useState<FontScopeId | null>(null);
    const [viewer, setViewer] = useState<Viewer | null>(null);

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
                    <FontSettingsPanel active={active} onActiveChange={setActive} onOpenViewer={setViewer} />
                </Dialog>
                {/* Beside the Options window, not inside it, so that closing this one leaves Options open. */}
                <ViewerDialog viewer={open ? viewer : null} onClose={() => setViewer(null)} />
                <ApplyConfirmDialog open={open && confirming} onClose={() => setConfirming(false)} />
                <SetDefaultConfirmDialog tab={open ? defaulting : null} onClose={() => setDefaulting(null)} />
            </>
        </Tag>
    );
}
