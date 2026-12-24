# Deploy notices

Tells open tutorial pages that a new version has been deployed, so they show an "Update pending" bar with a Refresh button.

- `src/functions/negotiate.js` hands a page the address of its WebSocket connection.
- `notify.js` runs in the deploy workflow and messages every connected page.

## Azure setup

1. In the Azure portal, create a **Web PubSub** resource on the **Free** tier and copy its connection string (under Keys).
2. In the Static Web App, under Environment variables, add `WEB_PUBSUB_CONNECTION_STRING` with that string.
3. In GitHub, under Settings > Secrets and variables > Actions, add a secret with the same name and value.

Until then the pages check only when the reader returns to the tab.
