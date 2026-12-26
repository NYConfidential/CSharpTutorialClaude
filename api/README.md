# Deploy notices

Tells open tutorial pages that a new version has been deployed, so they show an "Update pending" bar with a Refresh button.

- `src/functions/negotiate.js` hands a page the address of its WebSocket connection.
- `notify.js` runs in the deploy workflow and messages every connected page: after a deploy, and after its tests.

## Azure setup

1. In the Azure portal, create a **Web PubSub** resource on the **Free** tier and copy its connection string (under Keys).
2. In the Static Web App, under Environment variables, add `WEB_PUBSUB_CONNECTION_STRING` with that string.
3. In GitHub, under Settings > Secrets and variables > Actions, add a secret with the same name and value.

Until then the pages check only when the reader returns to the tab.

# Azure usage

The app's Options > Usage tab shows this month's cost of the resource group, the site's data out and requests, and the
Web PubSub traffic. `src/functions/usage.js` asks Azure for them and answers only the owner, signed in with GitHub.

## Setup

1. In the Azure portal, open Cloud Shell (Bash) and create a read-only service principal:

   ```bash
   SUB=$(az account show --query id -o tsv)
   SCOPE=/subscriptions/$SUB/resourceGroups/avjn-tutorials_group
   az ad sp create-for-rbac --name avjn-usage-reader --role Reader --scopes $SCOPE
   ```

   Keep the `appId`, `password` and `tenant` it prints. The password is a secret and is shown once.

2. Let it read costs too:

   ```bash
   APP_ID=$(az ad sp list --display-name avjn-usage-reader --query "[0].appId" -o tsv)
   az role assignment create --assignee $APP_ID --role "Cost Management Reader" --scope $SCOPE
   ```

3. In the Static Web App `avjn-tutorials`, under Environment variables, add:

   | Name | Value |
   | --- | --- |
   | `USAGE_TENANT_ID` | `tenant` |
   | `USAGE_CLIENT_ID` | `appId` |
   | `USAGE_CLIENT_SECRET` | `password` |
   | `USAGE_SUBSCRIPTION_ID` | what `az account show --query id -o tsv` prints |

4. On the site, open `/.auth/login/github?post_login_redirect_uri=/?usage`, then Options > Usage.

The password expires after a year; `az ad sp credential reset --id $APP_ID` makes a new one.
