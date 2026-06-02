import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

interface CustomerTags {
  shop: { customerTags: { edges: { node: string }[] } };
}

/**
 * @route /api/shop/customer-tags
 * @method GET
 * @description Get all customer tags of the shop
 */
export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const { admin } = await authenticate.admin(request);

    const response = await admin.graphql(`#graphql
     {
      shop {
        customerTags(first: 250) {
          edges {
            node
          }
        }
      }
    }`);

    const customerTags: CustomerTags = (await response.json()).data;

    const convertedCustomerTags = customerTags.shop.customerTags.edges.map(
      ({ node }) => ({
        value: node,
        label: node,
      }),
    );

    return json({
      data: convertedCustomerTags,
    });
  } catch (error) {
    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : error instanceof Response
              ? error.statusText
              : error,
      },
      { status: error instanceof Response ? error.status : 500 },
    );
  }
}
