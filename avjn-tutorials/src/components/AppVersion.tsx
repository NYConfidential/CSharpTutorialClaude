import { Tag } from "./Tag";

/** When this version was built, in the reader's own time zone, to the second. */
const BUILD_TIME_TEXT = new Date(__BUILD_TIME__).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
});

/** The version and build time, in small print under the page's title. */
export function AppVersion() {
    return (
        <Tag name="AppVersion">
            <p className="app-version" title={`${__APP_VERSION__} · ${BUILD_TIME_TEXT}`}>
                <span className="app-version-id">{__APP_VERSION__}</span>
                <span className="app-version-full">
                    <span className="app-version-sep">{" · "}</span>
                    <time dateTime={__BUILD_TIME__}>{BUILD_TIME_TEXT}</time>
                </span>
            </p>
        </Tag>
    );
}
