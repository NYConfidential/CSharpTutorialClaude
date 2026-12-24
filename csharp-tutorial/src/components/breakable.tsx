import { Fragment, type ReactNode } from "react";

/**
 * A long name such as "CancellationTokenSource.CreateLinkedTokenSource" with a place to break after each ".", "(", ","
 * and generic "<", so that on a narrow screen it wraps between its words. A word itself is never split.
 */
export function breakable(text: string): ReactNode {
    const parts = text.split(/(?<=[.(,<])(?=[^\s\d.(),<>;])/);

    return parts.map((part, i) => (
        <Fragment key={i}>
            {i > 0 && <wbr />}
            {part}
        </Fragment>
    ));
}
