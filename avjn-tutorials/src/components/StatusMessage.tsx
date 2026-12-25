import { Tag } from "./Tag";
import type { ReactNode } from "react";

interface Props {
    children: ReactNode;
    tone?: "info" | "error";
}

export function StatusMessage({ children, tone = "info" }: Props) {
    return (
        <Tag name="StatusMessage">
            <p className={`status-message status-${tone}`} role={tone === "error" ? "alert" : "status"}>
                {children}
            </p>
        </Tag>
    );
}
