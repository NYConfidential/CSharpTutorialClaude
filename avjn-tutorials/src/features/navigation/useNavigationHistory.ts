import type { RootState } from "../../app/store";
import { startHistory } from "./history";
import { useEffect } from "react";
import { useStore } from "react-redux";

/** Ties the app's navigation to the browser's history, so Back and Forward step through the places the reader picked. */
export function useNavigationHistory() {
    const store = useStore<RootState>();

    useEffect(() => startHistory(store), [store]);
}
