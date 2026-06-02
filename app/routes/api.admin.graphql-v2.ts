import {
  json,
  type ActionFunctionArgs,
  type TypedResponse,
} from "@remix-run/node";
import { authenticate } from "~/services/shopify.server";

interface RequestBody {
  query: string;
  variables: {
    [key: string]: any;
  };
}

interface ApiResponse {
  success: boolean;
  data?: any;
  error?: any;
}

export const action = async ({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<ApiResponse>> => {
  try {
    const { admin } = await authenticate.admin(request);

    const { query, variables } = (await request.json()) as RequestBody;

    const response = await admin.graphql(query, {
      variables,
    });

    const data = await response.json();

    return json({
      success: true,
      data: data,
    });
  } catch (error) {
    return json(
      {
        success: false,
        error: error,
      },
      {
        status: 500,
      },
    );
  }
};
