import { ActionFunctionArgs, json, LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { Box, Button, Card, EmptyState, Layout, Page } from "@shopify/polaris";
import { IndexTableTaxDisplayRuleList } from "~/components/TaxDisplay/IndexTableTaxDisplayRuleList";
import { authenticate } from "~/services/shopify.server";
import {
  checkActiveTaxDisplaySetting,
  deleteTaxDisplaySetting,
  getTaxDisplaySettings,
  upsertTaxdisplayMetafield,
} from "~/services/taxDisplay.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const taxDisplaySetting: any = await getTaxDisplaySettings(session.shop);
  return json({ taxDisplaySetting: taxDisplaySetting });
};
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const body = await request.json();
  const { action, data } = body;

  switch (action) {
    case "delete": {
      const result = await deleteTaxDisplaySetting(session.shop, data.id);
      await upsertTaxdisplayMetafield(session.shop, admin.graphql);
      return json({
        success: result?.success,
        message: result?.success
          ? "Tax display setting deleted successfully"
          : result?.error || "Failed to delete tax display setting",
      });
    }
    // case "activate": {
    //   const result = await checkActiveTaxDisplaySetting(
    //     session.shop,
    //     data.id,
    //     "activate",
    //   );
    //   return json({
    //     success: result?.success,
    //     message: result?.success
    //       ? "Tax display setting status updated successfully"
    //       : "Failed to update tax display setting status",
    //   });
    // }
    case "bulkDelete": {
      const results = await Promise.all(
        data.ids.map((id: number) => deleteTaxDisplaySetting(session.shop, id)),
      );
      const allSuccessful = results.every((r) => r?.success);
      await upsertTaxdisplayMetafield(session.shop, admin.graphql);
      return json({
        success: allSuccessful,
        message: allSuccessful
          ? "Tax display settings deleted successfully"
          : "Some tax display settings failed to delete",
      });
    }
    case "bulkActivate": {
      const results = await Promise.all(
        data.ids.map((id: number) =>
          checkActiveTaxDisplaySetting(session.shop, id, "activate"),
        ),
      );
      const allSuccessful = results.every((r) => r?.success);
      await upsertTaxdisplayMetafield(session.shop, admin.graphql);
      return json({
        success: allSuccessful,
        message: allSuccessful
          ? "Tax display settings activated successfully"
          : "Some tax display settings failed to activate",
      });
    }
    case "bulkDeactivate": {
      const results = await Promise.all(
        data.ids.map((id: number) =>
          checkActiveTaxDisplaySetting(session.shop, id, "deactivate"),
        ),
      );
      const allSuccessful = results.every((r) => r?.success);
      await upsertTaxdisplayMetafield(session.shop, admin.graphql);
      return json({
        success: allSuccessful,
        message: allSuccessful
          ? "Tax display settings deactivated successfully"
          : "Some tax display settings failed to deactivate",
      });
    }
  }
  return json({ success: false, message: "Action not found" });
};
export default function TaxDisplay() {
  const navigate = useNavigate();
  const { taxDisplaySetting } = useLoaderData<typeof loader>();

  return (
    <Page
      title="Tax display rule list"
      backAction={{
        content: "Management",
        onAction: async () => {
          navigate("/app/tax-display");
        },
      }}
      primaryAction={{
        content: "Create new rule",
        onAction: () => navigate("/app/tax-display/settings/new"),
      }}
      secondaryActions={
        <Button
          variant="secondary"
          onClick={() => navigate("/app/tax-display/setting/tax-rates")}
          accessibilityLabel="Tax rates"
        >
          Tax rates
        </Button>
      }
    >
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            {taxDisplaySetting?.length > 0 ? (
              <IndexTableTaxDisplayRuleList
                taxDisplaySetting={taxDisplaySetting}
              />
            ) : (
              <Card roundedAbove="xs">
                <EmptyState
                  heading="No rule in the list"
                  // action={{
                  //   content: "Create new tax",
                  //   onAction: () => {
                  //     navigate("/app/tax-display/settings/new");
                  //   },
                  // }}
                  image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
                >
                  <p>Add your first display rule for your B2B customers</p>
                </EmptyState>
              </Card>
            )}
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
