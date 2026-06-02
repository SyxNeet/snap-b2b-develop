import { json, type ActionFunctionArgs } from "@remix-run/node";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";
import { DUPLICATE_NAME_ERROR } from "~/utils/constants";

export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);

  try {
    const { name, priority } = await request.json();

    let nameError = null;
    let priorityError = null;

    if (name) {
      const duplicateNameRecord = await prisma.settingB2BPricing.findFirst({
        where: {
          shop: session.shop,
          name: name,
        },
      });

      if (duplicateNameRecord) {
        nameError = DUPLICATE_NAME_ERROR;
      }
    }

    if (priority !== undefined && priority !== null) {
      const existPriority = await prisma.settingB2BPricing.findFirst({
        where: {
          shop: session.shop,
          priority: parseInt(priority),
        },
      });

      if (existPriority) {
        priorityError = "Priority already exists";
      }
    }

    return json({
      success: true,
      nameError,
      priorityError,
    });
  } catch (error) {
    console.error("Error validating campaign:", error);
    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Validation failed",
      },
      { status: 500 },
    );
  }
}
