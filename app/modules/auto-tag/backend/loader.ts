import { type LoaderFunctionArgs, json } from "@remix-run/node";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";
import { getGraphqlData } from "./services";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  const { id } = params;
  const url = new URL(request.url);
  const duplicate = url.searchParams.get("duplicate");
  const isDuplicate = duplicate === "true";

  const graphqlData = await getGraphqlData(admin.graphql);

  // If id is "new", return null for create mode
  if (id === "new") {
    return json({ autoTagRule: null, isEdit: false, isDuplicate: false, graphqlData });
  }

  // Otherwise, fetch existing auto tag rule for edit/duplicate mode
  try {
    const autoTagRule = await prisma.autoTagRule.findFirst({
      where: {
        id: parseInt(id as string),
        shop: session.shop,
      },
    });

    if (!autoTagRule) {
      throw new Response("Auto tag rule not found", { status: 404 });
    }

    return json({
      autoTagRule: isDuplicate
        ? {
            ...autoTagRule,
            ruleName: autoTagRule.ruleName + " (Copy)",
            conditions: autoTagRule.conditions as any,
            actions: autoTagRule.actions as any,
          }
        : {
            ...autoTagRule,
            conditions: autoTagRule.conditions as any,
            actions: autoTagRule.actions as any,
          },
      graphqlData,
      isEdit: !isDuplicate,
      isDuplicate,
    });
  } catch (error) {
    console.error("Error loading auto tag rule:", error);
    throw new Response("Failed to load auto tag rule", { status: 500 });
  }
}
