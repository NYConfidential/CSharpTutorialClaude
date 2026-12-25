import { openedByRefresh } from "../../app/updateCheck";
import { Tag } from "../../components/Tag";
import { lazy, Suspense, useState } from "react";

// The Options window and all its tabs load when first opened, not with the first screen.
const OptionsDialog = lazy(async () => ({ default: (await import("./OptionsDialog")).OptionsDialog }));

/** The header's Options button and the window it opens, which is open from the start after the update bar's Refresh. */
export function OptionsButton() {
    const [open, setOpen] = useState(openedByRefresh);
    const [used, setUsed] = useState(openedByRefresh);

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
                        <OptionsDialog
                            open={open}
                            initialTab={openedByRefresh ? "history" : "app"}
                            onClose={() => setOpen(false)}
                        />
                    </Suspense>
                )}
            </>
        </Tag>
    );
}
