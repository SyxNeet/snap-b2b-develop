import { json, type ActionFunctionArgs } from "@remix-run/node";
import webhookQueue from "~/services/webhook.server";
import { authenticate } from "../services/shopify.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, session, admin, payload } =
    await authenticate.webhook(request);
  if (!admin) {
    // The admin context isn't returned if the webhook fired after a shop was uninstalled.
    return json("Webhook unauthorized", { status: 200 });
  }

  webhookQueue.push({ topic, shop, session, admin, payload });

  return json("Webhook processed successfully", { status: 200 });
};
