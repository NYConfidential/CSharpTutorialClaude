import { Fragment, type ReactNode } from "react";

/** The places in "CancellationTokenSource" where one word of the name ends and the next begins. */
const NAME_HUMP = /(?<=[a-z])(?=[A-Z])/;

function withBreaks(parts: string[]) {
    return parts.map((part, i) => (
        <Fragment key={i}>
            {i > 0 && <wbr />}
            {part}
        </Fragment>
    ));
}

/**
 * A long name such as "CancellationTokenSource.CreateLinkedTokenSource" with a place to break after each ".", "(", ","
 * and generic "<", so that on a narrow screen it wraps between its words. A word itself is never split.
 *
 * For a column that can be narrower than one long name, as the contents menu is beside the page, splitNames lets such a
 * name break between the words it is made of. It still moves to the next line whole whenever it fits there.
 */
export function breakable(text: string, splitNames = false): ReactNode {
    const parts = text.split(/(?<=[.(,<])(?=[^\s\d.(),<>;])/);

    if (!splitNames) {
        return withBreaks(parts);
    }

    return parts.map((part, i) => (
        <Fragment key={i}>
            {i > 0 && <wbr />}
            {part.split(/(\S{14,})/).map((word, j) =>
                j % 2 === 1 ? (
                    <span key={j} className="name-word">
                        {withBreaks(word.split(NAME_HUMP))}
                    </span>
                ) : (
                    word
                ),
            )}
        </Fragment>
    ));
}
