import { Dialog } from "../../components/Dialog";
import { FontDefaultsButtons, FontSettingsPanel } from "./FontSettingsPanel";

interface OptionsDialogProps {
    open: boolean;
    onClose: () => void;
}

export function OptionsDialog({ open, onClose }: OptionsDialogProps) {
    return (
        <Dialog
            open={open}
            title="Options"
            onClose={onClose}
            footer={
                <>
                    <FontDefaultsButtons />
                    <button type="button" className="reset-button close-button" onClick={onClose}>
                        Close
                    </button>
                </>
            }
        >
            <FontSettingsPanel />
        </Dialog>
    );
}
