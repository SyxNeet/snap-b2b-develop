import Queue from "better-queue";
import prisma from "./db.server";
import {
  addCustomerTags,
  removeCustomerNote,
  removeCustomerTags,
  updateCustomerNote,
} from "./shopify-customers.server";
import {
  addOrderTags,
  removeOrderTags,
  updateOrderNote,
} from "./shopify-order.server";

export const actionQueue = new Queue(
  async (job, cb) => {
    try {
      const { actionId } = job;
      const action = await prisma.autoTagRuleActionJob.findUnique({
        where: { id: actionId },
      });
      if (!action) return cb(null);

      switch (action.actionType) {
        case "add_customer_tag": {
          if (action.scheduleActionType === "Update to") {
            // remove previous added tag
            await removeCustomerTags(
              action.shop,
              action.resourceId,
              action.actionValue?.split(",") ?? [],
            );

            // Add new tag
            await addCustomerTags(
              action.shop,
              action.resourceId,
              action.scheduleActionValue?.split(",") ?? [],
            );
          } else {
            await removeCustomerTags(
              action.shop,
              action.resourceId,
              action.actionValue?.split(",") ?? [],
            );
          }

          break;
        }
        case "add_customer_note": {
          if (action.scheduleActionType === "Update to") {
            await removeCustomerNote(action.shop, action.resourceId);
          } else {
            await updateCustomerNote(
              action.shop,
              action.resourceId,
              action.scheduleActionValue ?? "",
            );
          }
          break;
        }
        case "add_order_note": {
          if (action.scheduleActionType === "Update to") {
            await updateOrderNote(
              action.shop,
              action.resourceId,
              action.scheduleActionValue ?? "",
            );
          } else {
            await updateOrderNote(action.shop, action.resourceId, "");
          }
          break;
        }
        case "add_order_tag": {
          if (action.scheduleActionType === "Update to") {
            await removeOrderTags(
              action.shop,
              action.resourceId,
              action.actionValue?.split(",") ?? [],
            );
            await addOrderTags(
              action.shop,
              action.resourceId,
              action.scheduleActionValue?.split(",") ?? [],
            );
          } else {
            await removeOrderTags(
              action.shop,
              action.resourceId,
              action.actionValue?.split(",") ?? [],
            );
          }
          break;
        }

        default:
          console.log("❓ Unknown action type:", action.actionType);
      }

      await prisma.autoTagRuleActionJob.update({
        where: { id: actionId },
        data: { status: "completed" },
      });

      cb(null);
    } catch (err) {
      console.error("❌ Job failed", err);
      cb(err);
    }
  },
  {
    concurrent: 5, // chạy 5 job song song
    maxRetries: 3, // retry tối đa 3 lần nếu fail
    retryDelay: 2000, // delay 2s giữa các lần retry
  },
);
