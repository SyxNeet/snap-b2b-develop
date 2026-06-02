import { json } from "@remix-run/node";
import { actionQueue } from "~/services/auto-tag-rule-action-queue.server";
import prisma from "~/services/db.server";

export async function action() {
  const now = new Date();

  const dueActions = await prisma.autoTagRuleActionJob.findMany({
    where: {
      status: "pending",
      runAt: { lte: now },
    },
    take: 500,
  });

  for (const act of dueActions) {
    actionQueue.push({ actionId: act.id });
    await prisma.autoTagRuleActionJob.update({
      where: { id: act.id },
      data: { status: "queued" },
    });
  }

  return json({
    success: true,
    queued: dueActions.length,
  });
}
