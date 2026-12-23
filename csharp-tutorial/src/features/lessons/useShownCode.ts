import type { CodeExample } from "../../types/lesson";
import { useCodeAtWidth, useOptionsCodeWidth } from "./codeWidths";
import { highlightCode } from "./highlight";
import { useMemo } from "react";

/** The code as formatted for the width chosen in Options > Code, highlighted, with where its width line stands. */
export function useShownCode(given: CodeExample) {
    // Only C# is laid out again for another width, so only a C# box has a width line.
    const isCSharp = given.language === "csharp" || given.language === "";
    // Discuss with Claude still sends the code as written.
    const width = useOptionsCodeWidth();
    const code = useCodeAtWidth(given.code, width);
    const example = { ...given, code };
    const html = useMemo(() => highlightCode(code, given.language), [code, given.language]);
    return { example, html, guide: isCSharp ? width : null };
}
