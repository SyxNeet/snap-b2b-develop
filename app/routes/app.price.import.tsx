import type { LoaderFunctionArgs } from "@remix-run/node";
import { json, Outlet, useSearchParams, useNavigate } from "@remix-run/react";
import { Page, Layout, Card } from "@shopify/polaris";
import { ImportProgressBar } from "~/components/PriceList/ImportWizard/ImportProgressBar";
import { authenticate } from "~/services/shopify.server";
import prisma from "~/services/db.server";
import { useEffect } from "react";
import { clearAllImportData } from "~/utils/pricing-import/storage";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Load all price list campaigns for dropdown
  const [priceListCampaigns, merchant] = await Promise.all([
    prisma.settingB2BPricing.findMany({
      where: {
        shop: session.shop,
        b2bPricingType: "PRICE_LIST",
      },
      select: {
        id: true,
        name: true,
        priority: true,
      },
      orderBy: { priority: "asc" },
    }),
    prisma.merchant.findFirst({
      where: {
        shop: session.shop,
      },
      select: {
        subscriptionPlan: true,
      },
    }),
  ]);

  return json({
    priceListCampaigns,
    subscriptionPlan: merchant?.subscriptionPlan || "free",
    shop: session.shop,
  });
}

export default function ImportPricingLayout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const step = parseInt(searchParams.get("step") || "1");

  // Cleanup ONLY on component unmount (when user truly leaves the page)
  // NOT when step changes
  useEffect(() => {
    return () => {
      // This only runs when component unmounts (user navigates away from /app/price/import)
      // Don't cleanup on step 4 (completed) as data is needed for display
      const currentStep = parseInt(
        new URLSearchParams(window.location.search).get("step") || "1",
      );
      if (currentStep !== 4) {
        clearAllImportData().catch(console.error);
      }
    };
  }, []); // Empty dependency array = only run on mount/unmount

  const handleCancel = async () => {
    await clearAllImportData();
    navigate("/app/price/list");
  };

  return (
    <Page
      title="Import Pricing"
      backAction={{
        content: "Cancel",
        onAction: handleCancel,
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <ImportProgressBar currentStep={step} />
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Outlet />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
