// Run by the deploy workflow: once the site is live, tells every open page to look for the new version; once the tests
// on the live site end, tells them the result (TESTS_RESULT and RUN_ID are set then).
import { WebPubSubServiceClient } from "@azure/web-pubsub";

const connectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;

// A plain http endpoint is only ever a local stand-in.
const service = new WebPubSubServiceClient(connectionString, "updates", {
  allowInsecureConnection: connectionString.startsWith("Endpoint=http://"),
});

const { TESTS_RESULT, RUN_ID } = process.env;
const message = TESTS_RESULT
  ? { type: "tests", passed: TESTS_RESULT === "success", run: Number(RUN_ID) }
  : { type: "deployed" };

await service.sendToAll(message);
console.log("Told the open pages:", JSON.stringify(message));
