import { app } from "@azure/functions";
import { WebPubSubServiceClient } from "@azure/web-pubsub";

/**
 * Gives a page the address of its own connection to the "updates" hub. The token names no roles, so a page can only
 * listen; messages to the others come from the deploy workflow alone.
 */
export async function negotiate() {
  const connectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;

  if (!connectionString) return { status: 503 };

  const service = new WebPubSubServiceClient(connectionString, "updates");
  const { url } = await service.getClientAccessToken();

  return { jsonBody: { url }, headers: { "Cache-Control": "no-store" } };
}

app.http("negotiate", {
  methods: ["GET"],
  authLevel: "anonymous",
  handler: negotiate,
});
