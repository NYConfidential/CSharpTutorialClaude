import { Tag } from "../../components/Tag";
import type { Page } from "../curriculum/pages";

/** "2026-12-24" as "24 December 2026", the same in every time zone. */
function dateText(date: string) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
}

/** When the page's code was last compiled and run. */
export function PageCheck({ page }: { page: Page }) {
    const { checked } = page.module;

    if (!checked) {
        return null;
    }

    return (
        <Tag name="PageCheck">
            <p className="page-check muted">
                Code last checked <time dateTime={checked}>{dateText(checked)}</time>
            </p>
        </Tag>
    );
}
