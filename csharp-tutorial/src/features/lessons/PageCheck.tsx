import { Tag } from "../../components/Tag";
import { levelPath } from "../curriculum/levelLabels";
import type { Page } from "../curriculum/pages";
import { deepLinkUrl } from "../discuss/deepLinks";

const NEW_ISSUE_URL = "https://github.com/nyconfidential/csharptutorialclaude/issues/new";

/** "2026-12-24" as "24 December 2026", the same in every time zone. */
function dateText(date: string) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
}

/** When the page's code was last compiled and run, and a link that reports an error on it as a GitHub issue. */
export function PageCheck({ page }: { page: Page }) {
    const { checked } = page.module;

    if (!checked) {
        return null;
    }

    const report = () =>
        `${NEW_ISSUE_URL}?${new URLSearchParams({
            title: `Error on ${levelPath(page.id)}: ${page.title}`,
            body: `Page: ${deepLinkUrl(page.id)}\nVersion: ${__APP_VERSION__}\n\nWhat is wrong:\n`,
        }).toString()}`;

    return (
        <Tag name="PageCheck">
            <p className="page-check muted">
                <span>
                    Code last checked <time dateTime={checked}>{dateText(checked)}</time>
                </span>
                <a href={report()} target="_blank" rel="noreferrer">
                    Report an error
                </a>
            </p>
        </Tag>
    );
}
