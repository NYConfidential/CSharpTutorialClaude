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
            floating
            footer={<FontDefaultsButtons scope={active} onClose={onClose} />}
        >
            <FontSettingsPanel active={active} onActiveChange={setActive} />
        </Dialog>
    );
}
