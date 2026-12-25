import { tutorial } from "./tutorials";

/** Builds the URL of a file in the open tutorial's folder under public/content/, respecting Vite's base path. */
export function contentUrl(path: string): string {
    return `${import.meta.env.BASE_URL}content/${tutorial.id}/${path}`;
}

export async function fetchJson<T>(path: string): Promise<T> {
    const response = await fetch(contentUrl(path));

    if (!response.ok) {
        throw new Error(`Could not load ${path} (HTTP ${response.status})`);
    }

    return (await response.json()) as T;
}

export type LoadStatus = "idle" | "loading" | "succeeded" | "failed";
