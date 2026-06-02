import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

/**
 * Get variant price by variant ID
 * @param param0
 * @returns
 */
export async function loader({ request, params }: LoaderFunctionArgs) {
  try {
    const { admin } = await authenticate.admin(request);
    const variantId = params.vid;
    const globalVariantId = "gid://shopify/ProductVariant/" + variantId;

    const response = await admin.graphql(
      `query getVariantPrice($variantId: ID!) {
    productVariant(id: $variantId) {
      price
    }
  }`,
      {
        variables: {
          variantId: globalVariantId,
        },
      },
    );

    const variant = await response.json();

    return {
      data: variant.data.productVariant.price,
    };
  } catch (error) {
    console.error("Fail to get variant price", JSON.stringify(error));
    throw new Response("Fail to get variant price", { status: 500 });
  }
}
