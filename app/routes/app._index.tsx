import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";

import { Box, Button, Layout, Page } from "@shopify/polaris";
import { useEffect } from "react";
import { ChooseFeatures } from "~/components/Dashboard/ChooseFeatures";
import CTACopyRight from "~/components/Dashboard/CTACopyright";
import { EarlyBirdPromotionPopup } from "~/components/Dashboard/EarlyBirdPromotionPopup";
import PromotionBanner from "~/components/Dashboard/PromotionBanner";
import RatingModal from "~/components/Dashboard/RatingModal";
import RecommendationApp from "~/components/Dashboard/RecommendationApp";
import { ReviewBanner } from "~/components/Dashboard/ReviewBanner";
import { useSessionBannersVisible } from "~/hooks/useSessionBanner";
import { getOrderAnalytics } from "~/services/analytics.server";
import prisma from "~/services/db.server";
import {
  getAppEmbedStatus,
  getStep2Status,
  updateDbCopyrightStatus,
} from "~/services/onboard.server";
import { upsertAppMetafieldsV2 } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  async function getGraphqlData() {
    const response = await admin.graphql(`{
      shop {
        currencyFormats {
          moneyFormat
        }
      }
    }`);

    const data = await response.json();

    return data.data;
  }

  const [merchant, { totalOrders, totalRevenue }, graphqlData] =
    await Promise.all([
      prisma.merchant.findFirst({
        where: { shop: session.shop },
        select: {
          enableCopyright: true,
          isReview: true,
          installAt: true,
          reinstallAt: true,
          subscriptionPlan: true,
        },
      }),
      getOrderAnalytics(session.shop),
      getGraphqlData(),
    ]);

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "getOnboardingStatus") {
    try {
      const [appEmbedStatus, step2Status] = await Promise.all([
        getAppEmbedStatus(admin, session),
        getStep2Status(session.shop),
      ]);
      return json({ appEmbedStatus, step2Status });
    } catch (error) {
      return json(
        {
          success: false,
          error: error instanceof Error ? error.message : JSON.stringify(error),
        },
        {
          status: 500,
        },
      );
    }
  }

  return json({
    activeAppEmbedUrl: `https://${session.shop}/admin/themes/current/editor?activateAppId=${process.env.SHOPIFY_THEME_EXTENSION_ID}/snap-b2b&context=apps`,
    copyrightStatus: merchant?.enableCopyright,
    isReview: merchant?.isReview,
    installAt: merchant?.installAt,
    reinstallAt: merchant?.reinstallAt,
    subscriptionPlan: merchant?.subscriptionPlan,
    totalOrders,
    totalRevenue,
    graphqlData,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    const { isEnableCopyright } = await request.json();

    await updateDbCopyrightStatus(session.shop, isEnableCopyright);
    await upsertAppMetafieldsV2({
      graphql: admin.graphql,
      metafields: [
        {
          key: "enableCopyright",
          type: "boolean",
          value: JSON.stringify(isEnableCopyright),
          namespace: "setting",
        },
      ],
    });

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : error,
    };
  }
};

export default function Index() {
  const {
    installAt,
    reinstallAt,
    isReview,
    subscriptionPlan,
    activeAppEmbedUrl,
  } = useLoaderData<any>();

  const fetcher = useFetcher<{ appEmbedStatus: boolean }>();

  const { isVisible, dismiss } = useSessionBannersVisible({
    recommendationApp: "hideRecommendationApp",
    promotionBanner: "hidePromotionBanner",
    reviewBanner: "hideReviewBanner",
    earlyBirdPromotionPopup: "hideEarlyBirdPromotionPopup",
  });

  useEffect(() => {
    function getAppEmbedStatus() {
      fetcher.submit({ action: "getOnboardingStatus" }, { method: "get" });
    }
    function visibilitychange() {
      if (document.visibilityState === "visible") getAppEmbedStatus();
    }
    getAppEmbedStatus();
    document.addEventListener("visibilitychange", visibilitychange);
    return () => {
      document.removeEventListener("visibilitychange", visibilitychange);
    };
    // eslint-disable-next-line
  }, []);

  return (
    <Page
      title="Get started with SnapB2B"
      primaryAction={<CTACopyRight />}
      secondaryActions={
        <Button
          variant="secondary"
          disabled={false}
          tone={fetcher.data?.appEmbedStatus ? "success" : "critical"}
          loading={fetcher.state === "loading"}
          onClick={() => {
            window.open(activeAppEmbedUrl);
          }}
        >
          {fetcher.data?.appEmbedStatus ? "App embed: ON" : "App embed: OFF"}
        </Button>
      }
    >
      <Box paddingBlockEnd="400">
        <Layout>
          {isVisible("recommendationApp") && (
            <Layout.Section>
              <ReviewBanner
                onClose={() => dismiss("recommendationApp")}
                installationDate={new Date(installAt)}
                reinstallDate={reinstallAt ? new Date(reinstallAt) : undefined}
                hasReviewed={isReview}
              />
            </Layout.Section>
          )}

          {/* <Layout.Section>
            <OnboardGuide />
          </Layout.Section> */}

          <Layout.Section>
            <ChooseFeatures />
          </Layout.Section>

          {isVisible("promotionBanner") && (
            <Layout.Section>
              <PromotionBanner onClose={() => dismiss("promotionBanner")} />
            </Layout.Section>
          )}

          {isVisible("reviewBanner") && (
            <Layout.Section>
              <RecommendationApp onClose={() => dismiss("reviewBanner")} />
            </Layout.Section>
          )}
        </Layout>
      </Box>

      {isVisible("earlyBirdPromotionPopup") && subscriptionPlan === "free" && (
        <EarlyBirdPromotionPopup
          isVisible={isVisible("earlyBirdPromotionPopup")}
          onClose={() => dismiss("earlyBirdPromotionPopup")}
        />
      )}

      <RatingModal />
    </Page>
  );
}

// const OnboardGuide = () => {
//   const fetcher = useFetcher();

//   const { activeAppEmbedUrl } = useLoaderData<any>();

//   // hide module
//   const hide = useField(false);

//   // collapse module
//   const open = useField(false);

//   // collapse step
//   const stepsOpen = useField<"step1" | "step2" | null>("step1");

//   const onDismiss = () => {
//     hide.onChange(true);
//     sessionStorage.setItem("hideOnboardGuide", "true");
//   };

//   const fetcherData: { appEmbedStatus: boolean; step2Status: boolean } =
//     fetcher.data as any;

//   const completedSteps = fetcherData
//     ? Object.values(fetcherData).filter((i) => i).length
//     : 999;

//   useEffect(() => {
//     function getAppEmbedStatus() {
//       fetcher.submit({ action: "getOnboardingStatus" }, { method: "get" });
//     }
//     function visibilitychange() {
//       if (document.visibilityState === "visible") getAppEmbedStatus();
//     }
//     getAppEmbedStatus();
//     document.addEventListener("visibilitychange", visibilitychange);
//     return () => {
//       document.removeEventListener("visibilitychange", visibilitychange);
//     };
//     // eslint-disable-next-line
//   }, []);

//   useEffect(() => {
//     stepsOpen.onChange(fetcherData?.appEmbedStatus === false ? "step1" : null);
//     // eslint-disable-next-line
//   }, [fetcherData?.appEmbedStatus]);

//   useEffect(() => {
//     open.onChange(completedSteps < 2);
//     // eslint-disable-next-line
//   }, [completedSteps]);

//   return (
//     !hide.value &&
//     (!fetcherData ? (
//       <Card roundedAbove="xs">
//         <BlockStack gap="200">
//           <Text variant="headingSm" as="h2" fontWeight="semibold">
//             Set up guide
//           </Text>
//           <Text variant="bodySm" as="p" tone="subdued">
//             Follow this guide and start selling wholesale
//           </Text>
//           <ClientOnly>
//             <Skeleton.Input active={true} size="default" />
//           </ClientOnly>
//         </BlockStack>
//       </Card>
//     ) : (
//       <Card roundedAbove="xs">
//         <Box>
//           <BlockStack gap="200">
//             <InlineStack align="space-between">
//               <Text variant="headingSm" as="h2" fontWeight="semibold">
//                 Set up guide
//               </Text>

//               <ButtonGroup>
//                 <Button variant="tertiary" icon={XIcon} onClick={onDismiss} />

//                 <Button
//                   variant="tertiary"
//                   icon={open.value ? ChevronUpIcon : ChevronDownIcon}
//                   accessibilityLabel="Displays detail guide"
//                   ariaControls="collapse-progress"
//                   onClick={() => {
//                     open.onChange(!open.value);
//                   }}
//                 />
//               </ButtonGroup>
//             </InlineStack>

//             <Text variant="bodySm" as="p" tone="subdued">
//               Follow this guide and start selling wholesale.
//             </Text>

//             <Box>
//               <Badge>{`${completedSteps} / 2 completed`}</Badge>
//             </Box>
//           </BlockStack>
//         </Box>

//         <Collapsible
//           open={open.value}
//           id="collapse-progress"
//           transition={{
//             duration: "500ms",
//             timingFunction: "ease-in-out",
//           }}
//           expandOnPrint
//         >
//           <BlockStack gap="050">
//             <div
//               className={`${stepsOpen.value === "step1" && "bg-[#F3F3F3]"} rounded-lg p-2 hover:bg-[#F3F3F3] mt-4`}
//             >
//               <InlineStack wrap={false} gap="300" blockAlign="start">
//                 <div className="flex">
//                   <MarkDoneButton isDone={fetcherData.appEmbedStatus} />
//                 </div>

//                 <BlockStack gap="200">
//                   <button
//                     // disabled={open === Step.ActivateAppEmbed}
//                     style={{ textAlign: "left", width: "100%" }}
//                     onClick={() =>
//                       stepsOpen.onChange(
//                         stepsOpen.value === "step1" ? null : "step1",
//                       )
//                     }
//                   >
//                     <Text variant="bodyMd" as="h3" fontWeight="semibold">
//                       Step 1: Activate app embed for B2B features to show on
//                       your storefront
//                     </Text>
//                   </button>

//                   <Collapsible
//                     open={stepsOpen.value === "step1"}
//                     id="basic-collapsible"
//                     transition={{
//                       duration: "300ms",
//                       timingFunction: "ease-in-out",
//                     }}
//                     expandOnPrint
//                   >
//                     <Button
//                       disabled={fetcherData.appEmbedStatus}
//                       loading={fetcher.state === "loading"}
//                       variant="primary"
//                       onClick={() => {
//                         window.open(activeAppEmbedUrl);
//                       }}
//                     >
//                       {fetcherData.appEmbedStatus ? "Activated" : "Activate"}
//                     </Button>
//                   </Collapsible>
//                 </BlockStack>
//               </InlineStack>
//             </div>

//             <div
//               className={`${stepsOpen.value === "step2" && "bg-[#F3F3F3]"} rounded-lg p-2 hover:bg-[#F3F3F3]`}
//             >
//               <InlineStack wrap={false} gap="300" blockAlign="start">
//                 <div className="flex">
//                   <MarkDoneButton isDone={fetcherData.step2Status} />
//                 </div>

//                 <button
//                   // disabled={open === Step.ChooseFeatureB2B}
//                   style={{ textAlign: "left", width: "100%" }}
//                   onClick={() => stepsOpen.onChange("step2")}
//                 >
//                   <Text variant="bodyMd" as="h6" fontWeight="semibold">
//                     Step 2: Choose the B2B features you're interested in below
//                   </Text>
//                 </button>
//               </InlineStack>
//             </div>
//           </BlockStack>
//         </Collapsible>
//       </Card>
//     ))
//   );
// };
