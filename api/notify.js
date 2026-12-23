// Run by the deploy workflow once the site is live: tells every open page to look for the new version.
import { WebPubSubServiceClient } from "@azure/web-pubsub";

const connectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;

// A plain http endpoint is only ever a local stand-in.
const service = new WebPubSubServiceClient(connectionString, "updates", {
  allowInsecureConnection: connectionString.startsWith("Endpoint=http://"),
});

await service.sendToAll({ type: "deployed" });
console.log("Told the open pages about the new version.");
