import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { Dialog } from "../../components/Dialog";
import { Tag } from "../../components/Tag";
import { getVoiceList } from "../narration/speech";
import { baseSaved, changesApplied, type FontScopeId } from "../settings/fontSettingsSlice";
import { settingChanges } from "./changes";

interface ApplyConfirmDialogProps {
    open: boolean;
    onClose: () => void;
}

function voiceName(uri: string): string {
    if (uri === "") {
        return "Default";
    }
    return getVoiceList().find((voice) => voice.voiceURI === uri)?.name ?? "Not on this device";
}

/** Asks before Apply saves: it lists what will change. Cancel saves nothing and leaves the changes on screen. */
export function ApplyConfirmDialog({ open, onClose }: ApplyConfirmDialogProps) {
    const dispatch = useAppDispatch();
    const { current, applied } = useAppSelector((state) => state.fontSettings);
    const changes = settingChanges(applied, current, voiceName);

    return (
        <Tag name="ApplyConfirmDialog">
            <Dialog
                open={open}
                title="Apply these settings?"
                className="confirm"
                onClose={onClose}
                footer={
                    <>
                        <button
                            type="button"
                            className="reset-button primary footer-push"
                            onClick={() => {
                                dispatch(changesApplied());
                                onClose();
                            }}
                        >
                            OK
                        </button>
                        <button type="button" className="reset-button" onClick={onClose}>
                            Cancel
                        </button>
                    </>
                }
            >
                <p>Clicking Apply applies these settings application-wide: on every page and in every tutorial.</p>
                <h3 className="confirm-heading">What will change:</h3>
                {changes.length === 0 && <p>Only your saved defaults; nothing on screen changes.</p>}
                <ul className="confirm-changes">
                    {changes.map(({ name, from, to }) => (
                        <li key={name}>
                            <strong>{name}:</strong> {from} &gt; {to}
                        </li>
                    ))}
                </ul>
            </Dialog>
        </Tag>
    );
}

const TAB_NAMES: Record<FontScopeId, string> = { app: "Application", menu: "Menu", code: "Code", content: "Contents" };

/** Asks before "Set as default" saves the tab's settings as the starting point. */
export function SetDefaultConfirmDialog({ tab, onClose }: { tab: FontScopeId | null; onClose: () => void }) {
    const dispatch = useAppDispatch();
    const name = tab ? TAB_NAMES[tab] : "";

    return (
        <Tag name="SetDefaultConfirmDialog">
            <Dialog
                open={tab !== null}
                title="Set as default?"
                className="confirm"
                onClose={onClose}
                footer={
                    <>
                        <button
                            type="button"
                            className="reset-button primary footer-push"
                            onClick={() => {
                                if (tab) {
                                    dispatch(baseSaved(tab));
                                }
                                onClose();
                            }}
                        >
                            OK
                        </button>
                        <button type="button" className="reset-button" onClick={onClose}>
                            Cancel
                        </button>
                    </>
                }
            >
                <p>
                    The {name} tab&rsquo;s settings become your starting point, shown as 100%. This is saved right away and
                    replaces the earlier default.
                </p>
                {tab === "app" && (
                    <p>Menu, Code and Contents follow Application again: their own font, font size and weight are dropped.</p>
                )}
            </Dialog>
        </Tag>
    );
}
