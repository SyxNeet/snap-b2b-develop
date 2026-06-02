import { type ActionFunctionArgs, json } from "@remix-run/node";
import prisma from "~/services/db.server";
import { authenticate } from "~/services/shopify.server";

export async function action({ request, params }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const formData = await request.formData();
    const actionType = formData.get("actionType") as string;
    const { id } = params;

    // Handle status toggle action
    if (actionType === "toggleStatus") {
      if (id === "new") {
        return json(
          { error: "Cannot toggle status for new rule" },
          { status: 400 },
        );
      }

      const existingRule = await prisma.autoTagRule.findFirst({
        where: {
          id: parseInt(id as string),
          shop: session.shop,
        },
      });

      if (!existingRule) {
        return json({ error: "Auto tag rule not found" }, { status: 404 });
      }

      const newStatus =
        existingRule.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

      const updatedRule = await prisma.autoTagRule.update({
        where: {
          id: parseInt(id as string),
          shop: session.shop,
        },
        data: {
          status: newStatus,
          updatedAt: new Date(),
        },
      });

      return json({
        success: true,
        data: updatedRule,
        message: `Auto tag rule ${newStatus.toLowerCase()}d successfully`,
      });
    }

    // Handle regular form submission
    const data = JSON.parse(formData.get("data") as string);
    const isDuplicateFlag = formData.get("isDuplicate") === "true";
    const { ruleName, priority, eventStart, combination, conditions, actions } =
      data;
    const priorityValue = parseInt(priority);

    // Check for duplicate priority
    const existingPriorityRule = await prisma.autoTagRule.findFirst({
      where: {
        shop: session.shop,
        priority: priorityValue,
        id: (id === "new" || isDuplicateFlag) ? undefined : { not: parseInt(id as string) },
      },
    });

    if (existingPriorityRule) {
      return json(
        {
          success: false,
          error: "Priority value already exists",
          fieldErrors: {
            priority: "Auto tag rule priority already exists",
          },
        },
        { status: 400 },
      );
    }

    // Check for duplicate rule name
    const existingNameRule = await prisma.autoTagRule.findFirst({
      where: {
        shop: session.shop,
        ruleName: ruleName,
        id: (id === "new" || isDuplicateFlag) ? undefined : { not: parseInt(id as string) },
      },
    });

    if (existingNameRule) {
      return json(
        {
          success: false,
          error: "Rule name already exists",
          fieldErrors: {
            ruleName: "Auto tag rule name already exists",
          },
        },
        { status: 400 },
      );
    }

    if (id === "new" || isDuplicateFlag) {
      // Create new AutoTagRule in database
      const autoTagRule = await prisma.autoTagRule.create({
        data: {
          shop: session.shop,
          ruleName,
          priority: priorityValue,
          eventStart,
          combination,
          conditions: conditions,
          actions: actions,
          status: "ACTIVE",
        },
      });

      console.log("Created auto tag rule with ID:", autoTagRule.id);
      // Server-side redirect after successful creation
      return {
        success: true,
        data: autoTagRule,
        message: isDuplicateFlag 
          ? "Auto tag rule duplicated successfully" 
          : "Auto tag rule created successfully",
        redirect: `/app/auto-tag/list`,
      };
    } else {
      // Update existing AutoTagRule
      const autoTagRule = await prisma.autoTagRule.update({
        where: {
          id: parseInt(id as string),
          shop: session.shop,
        },
        data: {
          ruleName,
          priority: priorityValue,
          eventStart,
          combination,
          conditions: conditions,
          actions: actions,
          updatedAt: new Date(),
        },
      });

      return json({
        success: true,
        data: autoTagRule,
        message: "Auto tag rule updated successfully",
      });
    }
  } catch (error) {
    console.error("Error saving auto tag rule:", error);
    return json({ error: "Failed to save auto tag rule" }, { status: 500 });
  }
}
