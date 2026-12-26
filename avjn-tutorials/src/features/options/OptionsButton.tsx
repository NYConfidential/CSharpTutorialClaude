import { openedByRefresh } from "../../app/updateCheck";
import { Tag } from "../../components/Tag";
import { lazy, Suspense, useState } from "react";

// The Options window and all its tabs load when first opened, not with the first screen.
const OptionsDialog = lazy(async () => ({ default: (await import("./OptionsDialog")).OptionsDialog }));
const ViewerDialog = lazy(async () => ({ default: (await import("./ViewerDialog")).ViewerDialog }));

/** The header's Options button and the window it opens. After the update bar's Refresh, the update history shows first. */
export function OptionsButton() {
    const [open, setOpen] = useState(false);
    const [used, setUsed] = useState(false);
    const [history, setHistory] = useState(openedByRefresh);

    return (
        <Tag name="OptionsButton">
            <>
                <Tag name="Button">
                    <button
                        type="button"
                        className="link-button"
                        aria-haspopup="dialog"
                        onClick={() => {
                            setUsed(true);
                            setOpen(true);
                        }}
                    >
                        Options
                    </button>
                </Tag>
                {used && (
                    <Suspense>
                        <OptionsDialog open={open} onClose={() => setOpen(false)} />
                    </Suspense>
                )}
                {history && (
                    <Suspense>
                        <ViewerDialog viewer="history" onClose={() => setHistory(false)} />
                    </Suspense>
                )}
            </>
        </Tag>
    );
}
