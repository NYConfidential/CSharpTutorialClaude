import { Tag } from "../../components/Tag";
import { Description } from "../options/Description";
import { SIGN_IN_URL, SIGN_OUT_URL, signedInName } from "./owner";
import { type ReactNode, useEffect, useState } from "react";

/** What /api/usage answers (api/src/functions/usage.js). */
type Part<T> = T | { error: string };

interface Usage {
    fetchedAt: string;
    resourceGroup: string;
    cost: Part<{ total: number; currency: string; services: { name: string; cost: number }[] }>;
    site: Part<{ bytesSent: number; requests: number; apiCalls: number }>;
    pubsub: Part<{ outboundBytes: number; messagesToday: number; peakConnections: number }>;
}

type State =
    | { kind: "loading" }
    | { kind: "signedOut" }
    | { kind: "notAllowed"; name?: string }
    | { kind: "notSetUp"; missing: string[] }
    | { kind: "failed"; message: string }
    | { kind: "ready"; usage: Usage };

// What the free plans include.
const SITE_BYTES = 100e9;
const MESSAGES_A_DAY = 20_000;
const CONNECTIONS = 20;

async function loadUsage(signal: AbortSignal): Promise<State> {
    const response = await fetch("/api/usage", { cache: "no-store", signal });
    // Static Web Apps answers 401 itself when nobody is signed in.
    if (response.status === 401) return { kind: "signedOut" };
    if (response.status === 403) return { kind: "notAllowed", name: await signedInName() };

    const body = (await response.json().catch(() => null)) as (Usage & { missing?: string[]; error?: string }) | null;
    if (!response.ok || !body) {
        return { kind: "failed", message: body?.error ?? "The usage service only runs on the deployed site." };
    }
    return body.missing ? { kind: "notSetUp", missing: body.missing } : { kind: "ready", usage: body };
}

/** Decimal units, as Azure counts them. */
function size(bytes: number): string {
    const units = ["B", "KB", "MB", "GB"];
    const step = Math.min(units.length - 1, bytes < 1000 ? 0 : Math.floor(Math.log10(bytes) / 3));
    return `${(bytes / 1000 ** step).toLocaleString(undefined, { maximumFractionDigits: step ? 1 : 0 })} ${units[step]}`;
}

function money(amount: number, currency: string): string {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
}

/** This month's Azure cost and usage, for the owner only. */
export function UsagePanel() {
    const [state, setState] = useState<State>({ kind: "loading" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        loadUsage(controller.signal).then(setState, () => {
            if (!controller.signal.aborted) setState({ kind: "failed", message: "You may be offline." });
        });
        return () => controller.abort();
    }, [attempt]);

    function refresh() {
        setState({ kind: "loading" });
        setAttempt((value) => value + 1);
    }

    return (
        <Tag name="UsagePanel">
            <div className="usage">
                <h4 className="font-group-heading">Azure usage</h4>

                {state.kind === "loading" && <p role="status">Loading…</p>}

                {state.kind === "signedOut" && (
                    <>
                        <p>Sign in to see the numbers. Only the owner of this site can.</p>
                        <p>
                            <a className="copy-button usage-action" href={SIGN_IN_URL}>
                                Sign in with GitHub
                            </a>
                        </p>
                    </>
                )}

                {state.kind === "notAllowed" && (
                    <>
                        <p>{state.name ? `${state.name} can't` : "This account can't"} see the usage of this site.</p>
                        <p>
                            <a className="copy-button usage-action" href={SIGN_OUT_URL}>
                                Sign out
                            </a>
                        </p>
                    </>
                )}

                {state.kind === "notSetUp" && (
                    <>
                        <p>
                            <strong>Not set up yet.</strong> Add these settings to the Static Web App, under Environment variables
                            (api/README.md has the steps):
                        </p>
                        <ul>
                            {state.missing.map((name) => (
                                <li key={name}>
                                    <code>{name}</code>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                {state.kind === "failed" && <p role="alert">The usage couldn't be loaded. {state.message}</p>}

                {state.kind === "ready" && <Numbers usage={state.usage} />}

                {(state.kind === "ready" || state.kind === "failed" || state.kind === "notSetUp") && (
                    <p>
                        <button type="button" className="copy-button usage-action" onClick={refresh}>
                            Refresh
                        </button>
                    </p>
                )}
            </div>
        </Tag>
    );
}

function Numbers({ usage }: { usage: Usage }) {
    const { cost, site, pubsub } = usage;

    return (
        <Tag name="UsageNumbers">
            <>
                <Section title="Cost this month" error={"error" in cost ? cost.error : undefined}>
                    {!("error" in cost) && (
                        <>
                            <p className="usage-total">{money(cost.total, cost.currency)}</p>
                            <dl>
                                {cost.services.map((service) => (
                                    <Row key={service.name} label={service.name}>
                                        {money(service.cost, cost.currency)}
                                    </Row>
                                ))}
                            </dl>
                        </>
                    )}
                </Section>

                <Section title="Website this month" error={"error" in site ? site.error : undefined}>
                    {!("error" in site) && (
                        <dl>
                            <Row label="Data sent out" used={site.bytesSent} limit={SITE_BYTES}>
                                {size(site.bytesSent)} of 100 GB
                            </Row>
                            <Row label="Requests">{site.requests.toLocaleString()}</Row>
                            <Row label="API calls">{site.apiCalls.toLocaleString()}</Row>
                        </dl>
                    )}
                </Section>

                <Section title="Update notices (Web PubSub)" error={"error" in pubsub ? pubsub.error : undefined}>
                    {!("error" in pubsub) && (
                        <dl>
                            <Row label="Messages today (estimate)" used={pubsub.messagesToday} limit={MESSAGES_A_DAY}>
                                {pubsub.messagesToday.toLocaleString()} of {MESSAGES_A_DAY.toLocaleString()}
                            </Row>
                            <Row label="Most connections at once" used={pubsub.peakConnections} limit={CONNECTIONS}>
                                {pubsub.peakConnections.toLocaleString()} of {CONNECTIONS}
                            </Row>
                            <Row label="Data sent this month">{size(pubsub.outboundBytes)}</Row>
                        </dl>
                    )}
                </Section>

                <Description name="About these numbers">
                    <p className="field-note">
                        Resource group {usage.resourceGroup}. Read from Azure{" "}
                        {new Date(usage.fetchedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}; Azure's
                        cost figures can be a day behind. The limits are those of the free plans, and the day is counted in UTC.
                    </p>
                </Description>
            </>
        </Tag>
    );
}

function Section({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
    return (
        <Tag name="UsageSection">
            <section>
                <h5>{title}</h5>
                {error ? <p>Azure didn't give this: {error}</p> : children}
            </section>
        </Tag>
    );
}

/** A name and its number, with a bar under them when the number has a limit. */
function Row({ label, used, limit, children }: { label: string; used?: number; limit?: number; children: ReactNode }) {
    return (
        <Tag name="UsageRow">
            <div className="usage-row">
                <dt>{label}</dt>
                <dd>{children}</dd>
                {limit !== undefined && <meter aria-label={label} min={0} max={limit} value={used} />}
            </div>
        </Tag>
    );
}
