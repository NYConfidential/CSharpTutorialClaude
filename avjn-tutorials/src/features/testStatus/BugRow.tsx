import "./bugRow.css";
import { answerBug, approvalCopied, APPROVE_TEXT, approveFix, closeCopied, subscribeToTests } from "./testStatus";
import { useSyncExternalStore } from "react";

/** The update bar's row for failed tests: approve the fix or put it off. */
export function BugRow() {
    const copied = useSyncExternalStore(subscribeToTests, approvalCopied);

    if (copied) {
        return (
            <div className="bug-row">
                <span>“{APPROVE_TEXT}” copied. Paste it in the chat.</span>
                <button type="button" className="button" onClick={closeCopied}>
                    Close
                </button>
            </div>
        );
    }

    return (
        <div className="bug-row">
            <span>Bug found, approve fix?</span>
            <span className="bug-row-buttons">
                <button type="button" className="button primary" onClick={approveFix}>
                    OK
                </button>
                <button type="button" className="button" onClick={answerBug}>
                    Cancel
                </button>
            </span>
        </div>
    );
}
