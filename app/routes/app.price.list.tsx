import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { useLoaderData, useNavigate, useNavigation } from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { AlertTriangleIcon } from "@shopify/polaris-icons";
import { lazy, Suspense, useState } from "react";
import { EmptyPriceList } from "~/components/PriceList/EmptyPriceList";
import { GuideInstallPricing } from "~/components/PriceList/GuideInstallPricing";
import { IndexTablePriceList } from "~/components/PriceList/IndexTablePriceList";
import { useSessionBannersVisible } from "~/hooks/useSessionBanner";
import {
  bulkDeleteB2BPricingSetting,
  bulkUpdateStatusB2BPricingSetting,
  calculateVariantCapacity,
  createDiscountAutomaticApp,
  deleteB2BPricingSetting,
  getActiveScheduleB2BPricingSettings,
  getB2BPricingSettings,
  getMerchantAutomaticDiscountAppId,
  optimizeB2BPricingForMetafield,
  updateDiscountAutomaticAppMetafields,
  updateMerchantAutomaticDiscountAppId,
  updateStatusB2BPricingSetting,
  validateCampaignActivation,
  VARIANT_MAX_THRESHOLD,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import { syncQofResolvedCatalogForShop } from "~/services/quick-order-form.server";
import { getActiveSubscription } from "~/services/pricing-plan.server";
import { upsertAppMetafieldsV3 } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";
import "~/styles/InstallProgress.css";

const Modal = lazy(() => import("../components/PriceInstall/LazyAntdModal"));
const PriceInstall = lazy(() => import("../components/PriceInstall"));

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const [
    listB2BSetting,
    activeCampaigns,
    graphqlData,
    activeScheduledCount,
    merchant,
    priceListCampaigns,
  ] = await Promise.all([
    getB2BPricingSettings(session.shop), // All campaigns for display list
    getB2BPricingSettings(session.shop, true), // Only active campaigns for capacity calculation
    getActiveSubscription(admin.graphql),
    getActiveScheduleB2BPricingSettings(session.shop),
    prisma.merchant.findFirst({
      where: {
        shop: session.shop,
      },
    }),
    prisma.settingB2BPricing.findMany({
      where: {
        shop: session.shop,
        b2bPricingType: "PRICE_LIST",
        settingB2BPricingType: "B2B_PRICE",
      },
      select: {
        id: true,
        name: true,
        priority: true,
      },
      orderBy: { priority: "asc" },
    }),
  ]);

  // Calculate variant capacity metrics using ACTIVE campaigns only
  const variantMetrics = calculateVariantCapacity(activeCampaigns);

  return {
    listB2BSetting,
    activeSubscription:
      graphqlData.currentAppInstallation.activeSubscriptions[0] || null,
    graphqlData,
    activeScheduledCount: activeScheduledCount.length,
    merchant,
    priceListCampaigns,
    variantMetrics,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);

  const requestBody: {
    action:
      | "delete"
      | "bulkActivate"
      | "bulkDeactivate"
      | "bulkDelete"
      | "updateStatus";
    data: any;
  } = await request.json();

  const response: {
    success: boolean;
    message: string;
    data: any;
    warning?: string;
  } = {
    success: true,
    message: "Success",
    data: null,
  };

  try {
    switch (requestBody.action) {
      case "delete":
        await deleteB2BPricingSetting(session.shop, requestBody.data.id);
        response.message = "Delete success";
        break;
      case "bulkActivate":
        // Run independent queries in parallel
        const [activeSubscription, merchant, campaignsToActivate] = await Promise.all([
          getActiveSubscription(admin.graphql),
          prisma.merchant.findFirst({
            where: { shop: session.shop },
          }),
          prisma.settingB2BPricing.findMany({
            where: {
              shop: session.shop,
              id: { in: requestBody.data.ids.map((id: string) => parseInt(id)) },
            },
          }),
        ]);

        // Pre-validate variant capacity before activating
        const activationValidation = await validateCampaignActivation(
          session.shop,
          campaignsToActivate,
          requestBody.data.ids.map((id: string) => parseInt(id)),
        );

        if (!activationValidation.canActivate) {
          response.success = false;
          response.message = activationValidation.message || "Cannot activate";
          return response;
        }

        if (activationValidation.showWarning) {
          response.warning = activationValidation.message || undefined;
        }

        if (
          activeSubscription.currentAppInstallation.activeSubscriptions
            .length === 0 &&
          merchant?.subscriptionPlan === "freeV0"
        ) {
          const sortedIds = requestBody.data.ids.sort(
            (a: string, b: string) => parseInt(b) - parseInt(a),
          );
          const latestSettingId = sortedIds[0];

          const allSettings = await getB2BPricingSettings(session.shop);
          if (allSettings.length > 0) {
            await bulkUpdateStatusB2BPricingSetting(
              session.shop,
              allSettings.map((setting) => setting.id),
              false,
            );
          }

          await bulkUpdateStatusB2BPricingSetting(
            session.shop,
            [latestSettingId],
            true,
          );
          response.message =
            "Only one pricing rule has been activated (Free plan limit)";
        } else {
          await bulkUpdateStatusB2BPricingSetting(
            session.shop,
            requestBody.data.ids,
            true,
          );
          response.message = "Pricing activated";
        }
        break;
      case "bulkDeactivate":
        await bulkUpdateStatusB2BPricingSetting(
          session.shop,
          requestBody.data.ids,
          false,
        );
        response.message = "Pricing deactivated";
        break;
      case "bulkDelete":
        await bulkDeleteB2BPricingSetting(session.shop, requestBody.data.ids);
        response.message = "Setting saved";
        break;
      case "updateStatus":
        // Pre-validate if activating
        if (requestBody.data.status === true) {
          const campaignToActivate = await prisma.settingB2BPricing.findFirst({
            where: {
              shop: session.shop,
              id: requestBody.data.id,
            },
          });

          if (campaignToActivate) {
            const statusValidation = await validateCampaignActivation(
              session.shop,
              [campaignToActivate],
              [requestBody.data.id],
            );

            if (!statusValidation.canActivate) {
              response.success = false;
              response.message = statusValidation.message || "Cannot activate";
              return response;
            }

            if (statusValidation.showWarning) {
              response.warning = statusValidation.message || undefined;
            }
          }
        }

        await updateStatusB2BPricingSetting(
          session.shop,
          requestBody.data.id,
          requestBody.data.status,
        );
        response.message = requestBody.data.status
          ? "Pricing activated"
          : "Pricing deactivated";
        break;
      default:
        throw new Error("Invalid action");
    }

    // Run post-action queries in parallel
    const [b2bPriceSettings, automaticDiscountAppId] = await Promise.all([
      getB2BPricingSettings(session.shop, true),
      getMerchantAutomaticDiscountAppId(session.shop),
    ]);

    let discountAppId = automaticDiscountAppId;
    if (!discountAppId) {
      discountAppId = await createDiscountAutomaticApp(
        admin.graphql,
        b2bPriceSettings.map((setting) => ({
          id: setting.id,
          name: setting.name,
        })),
      );
      await updateMerchantAutomaticDiscountAppId(
        session.shop,
        discountAppId,
      );
    } else {
      await updateDiscountAutomaticAppMetafields(
        admin.graphql,
        discountAppId,
        b2bPriceSettings.map((setting) => ({
          id: setting.id,
          name: setting.name,
        })),
      );
    }

    // Optimize data for metafield storage (keep only id + newPrice)
    const optimizedSettings = optimizeB2BPricingForMetafield(b2bPriceSettings);

    // Final capacity check using variant count
    const variantCapacity = calculateVariantCapacity(b2bPriceSettings);
    if (variantCapacity.isOverCapacity) {
      throw new Error(
        `The total number of variations in your active campaigns has exceeded the system limit (${VARIANT_MAX_THRESHOLD.toLocaleString('en-US')}). Changes cannot be saved. Please deactivate or delete some campaigns to continue.`,
      );
    }

    await upsertAppMetafieldsV3({
      graphql: admin.graphql,
      metafields: [
        {
          namespace: "setting",
          key: "setting-b2b-pricing",
          value: JSON.stringify(optimizedSettings),
          type: "json",
        },
      ],
    });

    await syncQofResolvedCatalogForShop(session.shop, admin);
  } catch (error) {
    response.success = false;
    response.message = error instanceof Error ? error.message : "Unknown error";
  }

  return response;
};

export const meta: MetaFunction = () => {
  return [{ title: "Price-list" }];
};

export default function PriceList() {
  const loaderData = useLoaderData<typeof loader>();
  const {
    listB2BSetting,
    activeSubscription,
    activeScheduledCount,
    merchant,
    variantMetrics,
  } = loaderData;
  const navigate = useNavigate();
  const [isRenderModal, setIsRenderModal] = useState(false);
  const navigation = useNavigation();
  const [showReachBanner, setShowReachBanner] = useState(true);
  const { isVisible, dismiss } = useSessionBannersVisible({
    instructionsBanner: "activeBanner",
  });

  return (
    <Page
      fullWidth
      title="Price list"
      primaryAction={{
        content: "Add new price rule",
        onAction: () => navigate("/app/price"),
      }}
      secondaryActions={
        <GuideInstallPricing setIsRenderModal={setIsRenderModal} />
      }
    >
      <Layout>
        {/* Warning - Near capacity (from loader data on page load) */}
        {variantMetrics.isNearCapacity && !variantMetrics.isOverCapacity && (
          <Layout.Section>
            <Banner tone="warning" icon={AlertTriangleIcon}>
              <Text as="p" variant="bodyMd">
                Warning: Your active campaigns currently have{" "}
                {variantMetrics.totalVariants.toLocaleString('en-US')}/
                {variantMetrics.maxThreshold.toLocaleString('en-US')} variants (
                {Math.round(
                  (variantMetrics.totalVariants / variantMetrics.maxThreshold) *
                    100,
                )}
                %), nearing the system limit. Consider deactivating unused campaigns.
              </Text>
            </Banner>
          </Layout.Section>
        )}

        {/* Critical Error - Over capacity */}
        {variantMetrics.isOverCapacity && (
          <Layout.Section>
            <Banner tone="critical" icon={AlertTriangleIcon}>
              <Text as="p" variant="bodyMd">
                Your active campaigns currently have{" "}
                {variantMetrics.totalVariants.toLocaleString('en-US')}/
                {variantMetrics.maxThreshold.toLocaleString('en-US')} variants (
                {Math.round(
                  (variantMetrics.totalVariants / variantMetrics.maxThreshold) *
                    100,
                )}
                %), exceeding the system limit. Please deactivate or delete some
                campaigns to continue.
              </Text>
            </Banner>
          </Layout.Section>
        )}

        {isVisible("activeBanner") &&
          !activeSubscription &&
          activeScheduledCount === 0 &&
          merchant?.subscriptionPlan === "freeV0" && (
            <Layout.Section>
              <Banner onDismiss={() => dismiss("activeBanner")}>
                <BlockStack gap="200">
                  <Text as="p" variant="bodyMd">
                    You can only have 01 active/scheduled B2B pricing on your
                    Free plan
                  </Text>

                  <InlineStack align="start">
                    <Button
                      variant="secondary"
                      onClick={() => navigate("/app/app-plan")}
                    >
                      Upgrade plan
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Banner>
            </Layout.Section>
          )}

        {showReachBanner &&
          !activeSubscription &&
          activeScheduledCount > 0 &&
          merchant?.subscriptionPlan === "freeV0" && (
            <Layout.Section>
              <Banner
                onDismiss={() => setShowReachBanner(false)}
                icon={AlertTriangleIcon}
                tone="warning"
              >
                <BlockStack gap="200">
                  <Text as="p" variant="bodyMd">
                    You have reached the maximum number of active/scheduled B2B
                    pricing on your plan ({1}/1)
                  </Text>

                  <InlineStack align="start">
                    <Button
                      variant="secondary"
                      onClick={() => navigate("/app/app-plan")}
                      loading={
                        navigation.location?.pathname === "/app/app-plan"
                      }
                    >
                      Upgrade plan
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Banner>
            </Layout.Section>
          )}

        <Layout.Section>
          <Box paddingBlockEnd="400">
            {listB2BSetting && listB2BSetting?.length > 0 ? (
              <IndexTablePriceList />
            ) : (
              <EmptyPriceList />
            )}
          </Box>
        </Layout.Section>
      </Layout>

      {isRenderModal && (
        <Suspense fallback={<div>Loading Modal...</div>}>
          <Modal
            title="Install pricing"
            centered
            open={true}
            destroyOnClose
            onOk={() => setIsRenderModal(false)}
            onCancel={() => setIsRenderModal(false)}
            footer={false}
            width={800}
          >
            <PriceInstall />
          </Modal>
        </Suspense>
      )}
    </Page>
  );
}
