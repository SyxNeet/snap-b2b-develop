import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session, admin } = await authenticate.public.appProxy(request);
    if (!session) {
      return json(null);
    }
    const { customerId, items, countryCode } = await request.json();
    const res = await admin.graphql(
      `mutation draftOrderCreate($input: DraftOrderInput!) {
      draftOrderCreate(input: $input) {
        draftOrder {
          invoiceUrl
        }
      }
    }`,
      {
        variables: {
          input: {
            customerId: customerId
              ? "gid://shopify/Customer/" + customerId
              : null,
            tags: ["snap-b2b"],
            lineItems: items.map((item: any) => ({
              variantId: "gid://shopify/ProductVariant/" + item.variantId,
              quantity: item.quantity,
              appliedDiscount: {
                description: "snap-b2b",
                value: item.discount || 0,
                valueType: "FIXED_AMOUNT",
                title: "snap-b2b",
              },
            })),
            marketRegionCountryCode: countryCode,
          },
        },
      },
    );

    const data = await res.json();
    return json({
      success: true,
      checkoutUrl: data.data.draftOrderCreate.draftOrder.invoiceUrl,
    });
  } catch (error) {
    console.log(error);
    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : JSON.stringify(error),
      },
      { status: 500 },
    );
  }
};
