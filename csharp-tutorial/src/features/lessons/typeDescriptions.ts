/** What each type is for, kept in descriptions.json and read only when a description is first opened. */

import { fetchJson } from "../../app/content";

/** Each description in the lesson prose's markup, keyed as the definitions are. */
type Descriptions = Record<string, string>;

let request: Promise<Descriptions> | null = null;

export function fetchDescriptions(): Promise<Descriptions> {
    // A failed request is forgotten, so opening a description again tries again.
    request ??= fetchJson<Descriptions>("descriptions.json").catch((error: unknown) => {
        request = null;
        throw error;
    });
    return request;
}
