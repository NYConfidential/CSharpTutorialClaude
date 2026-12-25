import { app } from "@azure/functions";

// Reports this month's Azure cost and usage to the site's owner, for the Options window's "Usage" tab. It signs in to
// Azure with a service principal that can only read (see ../../README.md), and the secret never leaves the server.

/** The only GitHub account that may see the numbers. */
const OWNER = "NYConfidential";

const REQUIRED = [
  "USAGE_TENANT_ID",
  "USAGE_CLIENT_ID",
  "USAGE_CLIENT_SECRET",
  "USAGE_SUBSCRIPTION_ID",
];
const ARM = "https://management.azure.com";

/** Azure limits how often cost can be asked for, so an answer is kept this long. */
const CACHE_MS = 10 * 60 * 1000;
let cache;

/** Who is signed in, from the header Static Web Apps adds (staticwebapp.config.json lets only signed-in calls in). */
function signedInUser(request) {
  const header = request.headers.get("x-ms-client-principal");
  if (!header) return undefined;
  try {
    return JSON.parse(Buffer.from(header, "base64").toString("utf8"));
  } catch {
    return undefined;
  }
}

export function isOwner(user) {
  return (
    user?.identityProvider === "github" &&
    user.userDetails?.toLowerCase() === OWNER.toLowerCase()
  );
}

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body;
  const message =
    body.error?.message ?? body.error_description ?? response.statusText;
  // The first line says what is wrong; Azure's trace ids follow it.
  throw new Error(
    `${response.status}: ${String(message).split("\n")[0].slice(0, 300)}`,
  );
}

async function signIn(env) {
  const response = await fetch(
    `https://login.microsoftonline.com/${env.USAGE_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: env.USAGE_CLIENT_ID,
        client_secret: env.USAGE_CLIENT_SECRET,
        scope: `${ARM}/.default`,
      }),
    },
  );
  return (await readJson(response)).access_token;
}

async function cost(group, token) {
  const response = await fetch(
    `${ARM}${group}/providers/Microsoft.CostManagement/query?api-version=2023-11-01`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "ActualCost",
        timeframe: "MonthToDate",
        dataset: {
          granularity: "None",
          aggregation: { totalCost: { name: "Cost", function: "Sum" } },
          grouping: [{ type: "Dimension", name: "ServiceName" }],
        },
      }),
    },
  );
  const { columns, rows } = (await readJson(response)).properties;
  const at = (name) => columns.findIndex((column) => column.name === name);
  const [amount, service, currency] = [
    at("Cost"),
    at("ServiceName"),
    at("Currency"),
  ];

  return {
    total: rows.reduce((sum, row) => sum + row[amount], 0),
    currency: rows[0]?.[currency] ?? "USD",
    services: rows
      .map((row) => ({ name: row[service], cost: row[amount] }))
      .sort((a, b) => b.cost - a.cost),
  };
}

/** A resource's daily values since `start`, as { metricName: [{ timeStamp, total, maximum }] }. */
async function metrics(resource, names, start, end, token) {
  const query = new URLSearchParams({
    "api-version": "2018-01-01",
    metricnames: names.join(","),
    timespan: `${start.toISOString()}/${end.toISOString()}`,
    interval: "P1D",
    aggregation: "Total,Maximum",
  });
  const response = await fetch(
    `${ARM}${resource}/providers/Microsoft.Insights/metrics?${query}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const { value } = await readJson(response);

  return Object.fromEntries(
    value.map((metric) => [
      metric.name.value,
      metric.timeseries[0]?.data ?? [],
    ]),
  );
}

const sum = (days = []) =>
  days.reduce((total, day) => total + (day.total ?? 0), 0);

export async function readUsage(env, now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const groupName = env.USAGE_RESOURCE_GROUP || "avjn-tutorials_group";
  const group = `/subscriptions/${env.USAGE_SUBSCRIPTION_ID}/resourceGroups/${groupName}`;
  const token = await signIn(env);

  // Each part fails on its own, so one missing permission or resource doesn't hide the rest.
  const part = (promise) =>
    promise.catch((error) => ({ error: error.message }));

  const [costs, site, pubsub] = await Promise.all([
    part(cost(group, token)),
    part(
      metrics(
        `${group}/providers/Microsoft.Web/staticSites/${env.USAGE_SITE_NAME || "avjn-tutorials"}`,
        ["BytesSent", "SiteHits", "FunctionHits"],
        start,
        now,
        token,
      ).then((data) => ({
        bytesSent: sum(data.BytesSent),
        requests: sum(data.SiteHits),
        apiCalls: sum(data.FunctionHits),
      })),
    ),
    part(
      metrics(
        `${group}/providers/Microsoft.SignalRService/webPubSub/${env.USAGE_PUBSUB_NAME || "avjn-tutorials-updates"}`,
        ["OutboundTraffic", "TotalConnectionCount"],
        start,
        now,
        token,
      ).then((data) => {
        const today = now.toISOString().slice(0, 10);
        const todays = (data.OutboundTraffic ?? []).filter((day) =>
          day.timeStamp.startsWith(today),
        );
        return {
          outboundBytes: sum(data.OutboundTraffic),
          // Azure has no message count: it bills each 2 KB sent out as one message.
          messagesToday: Math.ceil(sum(todays) / 2048),
          peakConnections: Math.max(
            0,
            ...(data.TotalConnectionCount ?? []).map((day) => day.maximum ?? 0),
          ),
        };
      }),
    ),
  ]);

  return {
    fetchedAt: now.toISOString(),
    resourceGroup: groupName,
    cost: costs,
    site,
    pubsub,
  };
}

export async function usage(request) {
  const headers = { "Cache-Control": "no-store" };
  if (!isOwner(signedInUser(request))) return { status: 403, headers };

  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) return { jsonBody: { missing }, headers };

  try {
    if (!cache || Date.now() - cache.at > CACHE_MS) {
      const body = await readUsage(process.env);
      // An answer with a failed part is asked for again next time.
      const complete = ![body.cost, body.site, body.pubsub].some(
        (section) => section.error,
      );
      if (!complete) return { jsonBody: body, headers };
      cache = { at: Date.now(), body };
    }
    return { jsonBody: cache.body, headers };
  } catch (error) {
    return { status: 502, jsonBody: { error: error.message }, headers };
  }
}

app.http("usage", {
  methods: ["GET"],
  authLevel: "anonymous",
  handler: usage,
});
