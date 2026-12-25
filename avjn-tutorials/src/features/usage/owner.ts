import { useEffect, useState } from "react";

// Who sees the Options window's "Usage" tab. This only hides the tab: the numbers themselves are guarded by the API,
// which answers nobody but the owner (api/src/functions/usage.js).

const OWNER = "NYConfidential";
const DEVICE_KEY = "csharp-tutorial:usage";

/** Signs in with GitHub and comes back with ?usage, which makes this device show the tab. */
export const SIGN_IN_URL = `/.auth/login/github?post_login_redirect_uri=${encodeURIComponent("/?usage")}`;
export const SIGN_OUT_URL = "/.auth/logout";

function readMark(): boolean {
    try {
        return localStorage.getItem(DEVICE_KEY) !== null;
    } catch {
        return false;
    }
}

function markDevice() {
    try {
        localStorage.setItem(DEVICE_KEY, "1");
    } catch {
        // Storage is blocked: the tab shows while the address has ?usage or the owner is signed in.
    }
}

// Read when the app starts, before moving around the app rewrites the address.
const asked = new URLSearchParams(window.location.search).has("usage");
if (asked) markDevice();

/** The signed-in account's name, or undefined when nobody is signed in or there is no sign-in (the dev server). */
export async function signedInName(): Promise<string | undefined> {
    try {
        const response = await fetch("/.auth/me", { cache: "no-store" });
        const body = (await response.json()) as { clientPrincipal?: { userDetails?: string } | null };
        return body.clientPrincipal?.userDetails;
    } catch {
        return undefined;
    }
}

/** True on a device the owner has used the sign-in link on, or while the owner is signed in. */
export function useShowUsage(): boolean {
    const [show, setShow] = useState(() => asked || readMark());

    useEffect(() => {
        if (show) return;
        let current = true;
        void signedInName().then((name) => {
            if (current && name?.toLowerCase() === OWNER.toLowerCase()) {
                markDevice();
                setShow(true);
            }
        });
        return () => {
            current = false;
        };
    }, [show]);

    return show;
}
