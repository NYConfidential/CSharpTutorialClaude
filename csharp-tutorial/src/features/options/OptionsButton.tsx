import { Tag } from "../../components/Tag";
import { lazy, Suspense, useState } from "react";

// The Options window and all its tabs load when first opened, not with the first screen.
const OptionsDialog = lazy(async () => ({ default: (await import("./OptionsDialog")).OptionsDialog }));

/** The header's Options button and the window it opens. */
export function OptionsButton() {
    const [open, setOpen] = useState(false);
    const [used, setUsed] = useState(false);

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
            </>
        </Tag>
    );
}
