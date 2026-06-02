import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";
import { serializeError } from "~/utils/helper";
import type { admin } from "~/utils/interface";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);
    type input = Parameters<admin["graphql"]>;
    const { options, query } = (await request.json()) as {
      query: input[0];
      options: input[1];
    };
    return {
      success: true,
      response: (await admin.graphql(query, options || undefined)).json(),
    };
  } catch (error) {
    return {
      success: false,
      error: await serializeError(error),
    };
  }
};
