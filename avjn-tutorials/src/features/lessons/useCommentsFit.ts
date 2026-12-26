import { useAppSelector } from "../../app/hooks";
import { uiZoom } from "../settings/uiZoom";
import { type RefObject, useLayoutEffect } from "react";

/**
 * For Options > Code > "On the line below when the line is too long": marks with .too-long each end-of-line comment
 * (see markEndComments in highlight.ts) whose line, comment and all, has more characters than fit across the code box,
 * so App.css shows that comment on the line below. It measures again when the box changes width, when the code font or
 * its size changes, and when a web font finishes loading.
 */
export function useCommentsFit(box: RefObject<HTMLPreElement | null>, html: string | null) {
    const { codeComments, code, app } = useAppSelector((state) => state.fontSettings.current);
    const fit = codeComments === "fit";

    useLayoutEffect(() => {
        const pre = box.current;
        if (!fit || !pre || html === null) {
            return;
        }
        const ends = [...pre.querySelectorAll<HTMLElement>(".comment-end")];
        if (ends.length === 0) {
            return;
        }

        function measure() {
            const target = pre!.querySelector("code") ?? pre!;
            const probe = document.createElement("span");
            probe.textContent = "0".repeat(100);
            probe.style.position = "absolute";
            probe.style.visibility = "hidden";
            probe.style.whiteSpace = "pre";
            target.appendChild(probe);
            const charWidth = probe.getBoundingClientRect().width / 100 / uiZoom();
            probe.remove();
            if (!charWidth) {
                return;
            }
            const style = getComputedStyle(pre!);
            const codeStyle = getComputedStyle(target);

            // Wrapped C# breaks before its box's width line, so the code can be narrower than the box.
            const inner = Math.min(
                pre!.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
                target.clientWidth - parseFloat(codeStyle.paddingLeft) - parseFloat(codeStyle.paddingRight),
            );

            const columns = Math.floor(inner / charWidth + 0.01);
            // A narrow screen shows a wide indent at half the size (App.css), so that line takes fewer columns.
            const halved = window.matchMedia("(max-width: 800px)").matches;
            for (const end of ends) {
                const line = end.closest<HTMLElement>(".code-line.wide");
                const saved = halved && line ? parseInt(line.style.getPropertyValue("--indent"), 10) / 2 : 0;
                end.classList.toggle("too-long", Number(end.dataset.length) - saved > columns);
            }
        }

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(pre);
        observer.observe(pre.querySelector("code") ?? pre);
        document.fonts.addEventListener("loadingdone", measure);
        return () => {
            observer.disconnect();
            document.fonts.removeEventListener("loadingdone", measure);
        };
    }, [box, html, fit, code, app]);
}
