import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

/**
 * @route /api/products
 * @method GET
 * @description Get all markets of the shop
 */
export async function loader({ request, params }: LoaderFunctionArgs) {
  try {
    const { admin } = await authenticate.admin(request);

    const queryStringParams = new URL(request.url).searchParams;
    const queryParamsObject = Object.fromEntries(queryStringParams.entries());

    return json({
      data: "13",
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
