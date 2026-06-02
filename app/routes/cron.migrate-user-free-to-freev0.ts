import {
  getActiveScheduleB2BPricingSettings,
  getB2BPricingSettings,
  optimizeB2BPricingForMetafield,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import {
  updatePageMetafield,
  upsertMetafields,
} from "~/services/shopifyClient.server";
import { ShopifyGraphQLClient } from "~/utils/shopifyGraphqlClient";

export async function loader() {
  try {
    // Lấy deploy date từ SystemSetting
    const deployDateSetting = await prisma.systemSetting.findFirst({
      where: {
        key: "PAID_PLAN_DEPLOY_DATE",
      },
    });

    if (!deployDateSetting) {
      console.error("Deploy date not found in SystemSetting");
      return new Response("Deploy date not found", { status: 404 });
    }

    const deployDate = new Date(deployDateSetting.value);
    const currentDate = new Date();

    // Tính toán ngày 30 ngày sau deploy date
    const thirtyDaysAfterDeploy = new Date(deployDate);
    thirtyDaysAfterDeploy.setDate(thirtyDaysAfterDeploy.getDate() + 30);

    // Kiểm tra xem đã đủ 30 ngày chưa
    if (currentDate < thirtyDaysAfterDeploy) {
      console.log(
        `Not yet 30 days since deploy date. Current: ${currentDate.toISOString()}, Required: ${thirtyDaysAfterDeploy.toISOString()}`,
      );
      return new Response("Not yet 30 days since deploy date", { status: 200 });
    }

    // Tìm và cập nhật tất cả user có subscriptionPlan = "free" thành "freeV0"
    const listMerchantInFreePlan = await prisma.merchant.findMany({
      where: {
        subscriptionPlan: "free",
      },
    });

    startMigration(listMerchantInFreePlan)
      .then((count) => {
        console.log(
          `Successfully migrated ${count} merchants from 'free' to 'freeV0'`,
        );
      })
      .catch((error) => {
        console.error("Error in migrate-user-free-to-freev0:", error);
      });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Migration started, ${listMerchantInFreePlan.length} merchants will be migrated.`,
        deployDate: deployDate.toISOString(),
        currentDate: currentDate.toISOString(),
        migrationDate: thirtyDaysAfterDeploy.toISOString(),
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error("Error in migrate-user-free-to-freev0:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );
  }
}

async function startMigration(listMerchantInFreePlan: any[]) {
  let count = 0;

  for (const merchant of listMerchantInFreePlan) {
    try {
      const session = await prisma.session.findFirst({
        where: {
          shop: merchant.shop,
        },
      });

      if (!session) {
        throw new Error(`No access token found for merchant ${merchant.shop}`);
      }

      const client = new ShopifyGraphQLClient(
        merchant.shop,
        session.accessToken,
      );

      await prisma.merchant.update({
        where: {
          id: merchant.id,
        },
        data: {
          subscriptionPlan: "freeV0",
        },
      });

      const activeSettingB2bPricing = await getActiveScheduleB2BPricingSettings(
        merchant.shop,
      );

      const activeRegistrationForm = await prisma.registrationForm.findMany({
        where: {
          shop: merchant.shop,
          status: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const [mostRecentSetting, ...toDeactivate] = activeSettingB2bPricing;
      const [mostRecentRegistrationForm, ...toDeactivateRegistrationForm] =
        activeRegistrationForm;

      for (const setting of toDeactivate) {
        await prisma.settingB2BPricing.update({
          where: { id: setting.id },
          data: {
            startDate: new Date(),
            endDate: new Date(),
            lastEndDate: setting.endDate,
            lastStartDate: setting.startDate,
          },
        });
      }

      for (const registrationForm of toDeactivateRegistrationForm) {
        const updatedRegistrationForm = await prisma.registrationForm.update({
          where: { id: registrationForm.id },
          data: { status: false, lastStatus: true },
        });

        await updatePageMetafield(
          client,
          "gid://shopify/Page/" + registrationForm.pageId,
          {
            type: "registration",
            form: updatedRegistrationForm,
          },
        );
      }

      const [b2bPriceSettings, registrationForms] = await Promise.all([
        getB2BPricingSettings(session.shop, true),
        prisma.registrationForm.findMany({
          where: { shop: session.shop },
        }),
      ]);

      // Optimize B2B pricing data for metafield storage
      const optimizedB2BSettings = optimizeB2BPricingForMetafield(b2bPriceSettings);

      await upsertMetafields(client, [
        {
          namespace: "setting",
          key: "setting-b2b-pricing",
          type: "json",
          value: JSON.stringify(optimizedB2BSettings),
        },
        {
          namespace: "setting",
          key: "registration-forms",
          type: "json",
          value: JSON.stringify(registrationForms),
        },
      ]);

      count++;
    } catch (error) {
      console.error(
        "Migrate merchant ",
        merchant.shop,
        " failed",
        JSON.stringify(error),
      );
    }
  }

  return count;
}
