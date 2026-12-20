import { Dialog } from "../../components/Dialog";
import type { FontScopeId } from "../settings/fontSettingsSlice";
import { FontDefaultsButtons, FontSettingsPanel } from "./FontSettingsPanel";
import { useState } from "react";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    const [active, setActive] = useState<FontScopeId>("app");

    return (
        <Dialog
            open={open}
            title="Options"
            onClose={onClose}
            footer={
                <>
                    {/* A new key drops a pending confirmation when the tab changes or the window closes. */}
                    <FontDefaultsButtons key={`${active}-${open}`} scope={active} />
                    <button type="button" className="reset-button close-button" onClick={onClose}>
                        Close
                    </button>
                </>
            }
        >
            <FontSettingsPanel active={active} onActiveChange={setActive} />
        </Dialog>
    );
}
