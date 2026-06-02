import type { LoaderFunctionArgs } from "@remix-run/node";
import prisma from "~/services/db.server";
import {
  formatColumnText,
  getMetricsColumn,
  sendMessageToLarkSuite,
} from "~/services/lark-suite.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  sendDailyReport();
  return null;
};

const sendDailyReport = async () => {
  const totalUseB2BPricing = await prisma.settingB2BPricing.groupBy({
    by: ["shop"],
    _count: {
      shop: true,
    },
  });

  const totalUseRegistrationForm = await prisma.registrationForm.groupBy({
    by: ["shop"],
    _count: {
      shop: true,
    },
  });

  const totalUseQuickOrderForm = await prisma.quickOrderForm.groupBy({
    by: ["shop"],
    _count: {
      shop: true,
    },
  });

  const totalUseHidePrice = await prisma.settingHidePrice.groupBy({
    by: ["shop"],
    _count: {
      shop: true,
    },
  });

  const metrics = getMetricsColumn(
    totalUseB2BPricing.length,
    totalUseRegistrationForm.length,
    totalUseQuickOrderForm.length,
    totalUseHidePrice.length,
  );
  const formatted = formatColumnText(metrics);
  const formattedWithDetail = `📊 Daily Metrics SnapB2B:\n\n${formatted}\n\n📋 Paste vào Excel sẽ ra 1 cột.\nDetail: \nTotal Use B2B Pricing: ${totalUseB2BPricing.length}\nTotal Use Registration Form: ${totalUseRegistrationForm.length}\nTotal Use Quick Order Form: ${totalUseQuickOrderForm.length}\nTotal Use Hide Price: ${totalUseHidePrice.length}`;

  sendMessageToLarkSuite(formattedWithDetail);
};
