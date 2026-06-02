import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

export interface Markets {
  markets: MarketsClass;
}

export interface MarketsClass {
  nodes: Node[];
}

export interface Node {
  name: string;
  handle: string;
  enabled: boolean;
}

/**
 * @route /api/shop/markets
 * @method GET
 * @description Get all markets of the shop
 */
export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const { admin } = await authenticate.admin(request);

    const response = await admin.graphql(
      `#graphql
      query getShopMarkets($first: Int!) {
        markets(first: $first) {
          nodes {
            name
            handle
            enabled
          }
        }
      }`,
      {
        variables: {
          first: 250,
        },
      },
    );

    const markets: Markets = (await response.json()).data;
    const enabledMarkets = markets.markets.nodes.filter(
      (market) => market.enabled,
    );

    return json({
      data: enabledMarkets,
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
