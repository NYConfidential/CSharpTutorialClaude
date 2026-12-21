import { Dialog } from "../../components/Dialog";
import { FontDefaultsButtons, FontSettingsPanel, type OptionsTab } from "./FontSettingsPanel";
import { useState } from "react";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    const [active, setActive] = useState<OptionsTab>("app");

    return (
        <Dialog
            open={open}
            title="Options"
            onClose={onClose}
            floating
            footer={<FontDefaultsButtons tab={active} onClose={onClose} />}
        >
            <FontSettingsPanel active={active} onActiveChange={setActive} />
        </Dialog>
    );
}
