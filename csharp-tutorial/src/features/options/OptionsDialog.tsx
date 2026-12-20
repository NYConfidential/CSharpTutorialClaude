import { Dialog } from "../../components/Dialog";
import { FontSettingsPanel } from "./FontSettingsPanel";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    return (
        <Dialog open={open} title="Options" onClose={onClose}>
            <FontSettingsPanel />
        </Dialog>
    );
}
