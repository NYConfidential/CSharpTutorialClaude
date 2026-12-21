import { useAppSelector } from "../../app/hooks";
import { FACTORY_CODE_WIDTH } from "../settings/fontSettingsSlice";
import { useEffect, useMemo, useSyncExternalStore } from "react";

/**
 * The C# examples formatted for a code width: the one chosen in Options > Code, or the one a code box's own scale is
 * set to. The content holds them at the factory width; scripts/format-csharp.mjs writes public/code-widths/<width>.json
 * for each other width, with only the snippets that print differently, keyed by codeKey() of the content's code. A width's file is loaded the first time it is chosen,
 * and until it arrives (or if it can't be loaded) the code shows as the content holds it.
 */
type Variants = Readonly<Record<string, string>>;

const loaded = new Map<number, Variants>();
const requested = new Set<number>();
const listeners = new Set<() => void>();

/** The same key as codeKey() in scripts/format-csharp.mjs: the 32-bit FNV-1a hash of the UTF-16 code units, in hex. */
export function codeKey(code: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < code.length; i++) {
        hash ^= code.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
}

function load(width: number) {
    if (requested.has(width)) {
        return;
    }
    requested.add(width);
    fetch(`${import.meta.env.BASE_URL}code-widths/${width}.json`)
        .then((response) => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json() as Promise<Variants>;
        })
        .then((variants) => {
            loaded.set(width, variants);
            listeners.forEach((listener) => listener());
        })
        .catch(() => {
            // The code keeps the factory layout; choosing the width again tries once more.
            requested.delete(width);
        });
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** Starts loading a width's file, so it is likely there by the time the code switches to that width. */
export function preloadCodeWidth(width: number) {
    if (width !== FACTORY_CODE_WIDTH) {
        load(width);
    }
}

/** The code width chosen in Options > Code, which every code box starts from. */
export function useOptionsCodeWidth(): number {
    return useAppSelector((state) => state.fontSettings.current.codeWidth);
}

/** The code as it prints at this width. Code that isn't C#, or prints the same, comes back as it is. */
export function useCodeAtWidth(code: string, width: number): string {
    const variants = useSyncExternalStore(subscribe, () => loaded.get(width));
    const key = useMemo(() => codeKey(code), [code]);

    useEffect(() => {
        preloadCodeWidth(width);
    }, [width]);

    return width === FACTORY_CODE_WIDTH ? code : (variants?.[key] ?? code);
}
