import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  filterActivePricingSettings,
  getDraftOrder,
  getDraftOrderLineItems,
  updateB2bDraftOrderLineItems,
  updateDraftOrder,
} from "~/services/b2b-draft-order.sever";
import { getB2BPricingSettings } from "~/services/b2b-pricing.server";
import { authenticate } from "~/services/shopify.server";
import { serializeError } from "~/utils/helper";

export async function loader({ request }: LoaderFunctionArgs) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "https://extensions.shopifycdn.com",
        "Access-Control-Allow-Methods":
          "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }
  return new Response();
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const {
    cors,
    session: { shop },
    admin: { graphql },
  } = await authenticate.admin(request);
  try {
    // The authenticate.admin method returns a CORS method to automatically wrap responses so that extensions, which are hosted on extensions.shopifycdn.com, can access this route.

    const orderId: string = (await request.json()).id;
    if (!orderId)
      return cors(json({ success: false, error: "No order id", ec: 701 }));

    const order = await getDraftOrder(orderId, graphql);
    if (!order)
      return cors(json({ success: false, ec: 702, error: "No order found" }));

    const pricingSettings = await getB2BPricingSettings(shop, true);
    if (pricingSettings.length < 1)
      return cors(
        json({ success: false, ec: 703, error: "No pricing settings found" }),
      );

    const activePricingSettings = filterActivePricingSettings({
      customer: order.customer,
      pricingSettings,
    });
    if (activePricingSettings.length < 1)
      return cors(
        json({
          success: false,
          ec: 704,
          error: "No active pricing settings found",
        }),
      );

    // const merchant = await prisma.merchant.findFirst({
    //   where: {
    //     shop,
    //   },
    // });
    // if (!merchant) {
    //   return cors(
    //     json({ success: false, ec: 705, error: "No merchant found" }),
    //   );
    // }

    // let currencyRate = 1;

    // const presentCurrencyCode =
    //   order.totalPriceSet.presentmentMoney.currencyCode;
    const shopCurrencyCode = order.totalPriceSet.shopMoney.currencyCode;
    // if (presentCurrencyCode !== shopCurrencyCode) {
    //   let baseProductId = merchant.baseExchangeRateProductId;
    //   if (!baseProductId) {
    //     baseProductId = await createBaseExchangeRateProduct(shop, graphql);
    //   }
    //   currencyRate = await getCurrencyRate(graphql, "VN", baseProductId);
    // }

    const lineItems = getDraftOrderLineItems(order.lineItems.nodes);

    const { lineItems: updatedLineItems, updated } =
      updateB2bDraftOrderLineItems(
        lineItems,
        activePricingSettings,
        shopCurrencyCode,
      );

    if (!updated) {
      return cors(json({ success: false, ec: 706, error: "No changes" }));
    }
    await updateDraftOrder(orderId, updatedLineItems, graphql);
    return cors(json({ success: true, ec: 708 }));
  } catch (error) {
    return cors(
      json({ success: false, ec: 707, error: await serializeError(error) }),
    );
  }
};
