import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Banner,
  Box,
  Button,
  Card,
  EmptyState,
  Layout,
  Page,
} from "@shopify/polaris";
import { useState, useEffect } from "react";
import { IndexTableTaxExemptList } from "~/components/TaxExempt/IndexTableTaxExemptList";
import { authenticate } from "~/services/shopify.server";
import {
  compareTaxRate,
  createTaxRateMetafield,
  getTaxData,
  getTaxRateDate,
  upsertTaxRate,
} from "~/services/taxDisplay.server";
import {
  checkActiveTaxExemptSetting,
  deleteTaxExemptSetting,
  getTaxExemptSettings,
  upsertTaxExemptMetafield,
} from "~/services/taxExempt.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getTaxExemptSettings(session.shop);
  return json({ taxExemptSettings: settings ?? [] });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  let actionType: string | null = null;
  let data: any = null;
  const contentType = request.headers.get("Content-Type") || "";
  if (contentType.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    actionType = body?.action ?? null;
    data = body?.data ?? null;
  } else {
    const formData = await request.formData();
    actionType = formData.get("action") as string | null;
    const dataRaw = formData.get("data");
    if (dataRaw != null && typeof dataRaw === "string") {
      try {
        data = JSON.parse(dataRaw);
      } catch {
        data = null;
      }
    }
  }

  if (!actionType) {
    return json({ success: false, message: "Action not found" });
  }

  switch (actionType) {
    case "delete": {
      const result = await deleteTaxExemptSetting(session.shop, data.id);
      await upsertTaxExemptMetafield(session.shop, admin.graphql);
      return json({
        success: result?.success ?? false,
        message: result?.success
          ? "Tax exempt rule deleted successfully"
          : (result?.error ?? "Failed to delete"),
      });
    }
    case "bulkDelete": {
      const results = await Promise.all(
        (data.ids as number[]).map((id) =>
          deleteTaxExemptSetting(session.shop, id),
        ),
      );
      const allOk = results.every((r) => r?.success);
      await upsertTaxExemptMetafield(session.shop, admin.graphql);
      return json({
        success: allOk,
        message: allOk
          ? "Tax exempt rules deleted successfully"
          : "Some rules could not be deleted",
      });
    }
    case "bulkActivate": {
      const results = await Promise.all(
        (data.ids as number[]).map((id) =>
          checkActiveTaxExemptSetting(session.shop, id, "activate"),
        ),
      );
      const allOk = results.every((r) => r?.success);
      await upsertTaxExemptMetafield(session.shop, admin.graphql);
      return json({
        success: allOk,
        message: allOk
          ? "Tax exempt rules activated successfully"
          : "Some rules could not be activated",
      });
    }
    case "bulkDeactivate": {
      const results = await Promise.all(
        (data.ids as number[]).map((id) =>
          checkActiveTaxExemptSetting(session.shop, id, "deactivate"),
        ),
      );
      const allOk = results.every((r) => r?.success);
      await upsertTaxExemptMetafield(session.shop, admin.graphql);
      return json({
        success: allOk,
        message: allOk
          ? "Tax exempt rules deactivated successfully"
          : "Some rules could not be deactivated",
      });
    }
    case "sync": {
      // Refresh tax exempt metafield (rules + global shop tax settings)
      await upsertTaxExemptMetafield(session.shop, admin.graphql);

      // Sync tax rate from Shopify and update tax rate metafield
      try {
        const taxData = await getTaxData(admin, session);
        const countries = taxData?.data?.data?.map((country: any) => ({
          id: country.id,
          name: country.name,
          code: country.code,
          tax_rates: country.tax,
          collectionData: [],
        }));
        const taxRate = await getTaxRateDate(session.shop);
        const taxRateList = await compareTaxRate(
          countries ?? [],
          (taxRate?.data as any[]) || [],
        );
        const upserted = await upsertTaxRate(session.shop, taxRateList);
        await createTaxRateMetafield(admin.graphql, upserted);
      } catch (err) {
        console.error("Tax rate sync failed:", err);
        return json({
          success: true,
          message:
            "Tax exempt and global settings synced. Tax rate sync had an error.",
        });
      }

      return json({
        success: true,
        message:
          "Tax exempt, global settings, and tax rates synced successfully.",
      });
    }
    default:
      return json({ success: false, message: "Action not found" });
  }
};

export default function TaxExemptIndex() {
  const navigate = useNavigate();
  const { taxExemptSettings } = useLoaderData<typeof loader>();
  const [dismissSyncNotice, setDismissSyncNotice] = useState(false);
  const syncFetcher = useFetcher<{ success?: boolean; message?: string }>();

  useEffect(() => {
    if (syncFetcher.state !== "idle" || !syncFetcher.data) return;
    const msg = syncFetcher.data?.message;
    if (msg && typeof (window as any).shopify?.toast?.show === "function") {
      (window as any).shopify.toast.show(msg);
    }
  }, [syncFetcher.state, syncFetcher.data]);

  const handleSyncNow = () => {
    const formData = new FormData();
    formData.append("action", "sync");
    syncFetcher.submit(formData, { method: "POST" });
  };

  return (
    <Page
      title="Tax exemption"
      backAction={{
        content: "Tax settings",
        onAction: () => navigate("/app/tax-display/manage"),
      }}
      primaryAction={{
        content: "Add new tax exempt",
        onAction: () => navigate("/app/tax-exempt/new"),
      }}
      secondaryActions={
        <Button
          variant="secondary"
          onClick={() => navigate("/app/tax-exempt/form-settings")}
          accessibilityLabel="Custom Tax Exempt Form"
        >
          Custom Tax Exempt Form
        </Button>
      }
    >
      <Box paddingBlockEnd="400">
        <Box paddingBlockEnd="300">
          <Banner tone="warning" title="Digital goods tax discount behavior">
          Shopify does not currently provide an indicator to distinguish digital products from physical products through the API. Because of this limitation, tax-exempt discounts created in Snap B2B may not work correctly for digital products if you have configured specific tax behavior for them in Shopify.
          </Banner>
        </Box>
        <Layout>
          <Layout.Section>
            {taxExemptSettings?.length > 0 ? (
              <IndexTableTaxExemptList taxExemptSettings={taxExemptSettings} />
            ) : (
              <Card roundedAbove="xs">
                <EmptyState
                  heading="No tax exempt rules yet"
                  image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
                  action={{
                    content: "Add new tax exempt",
                    onAction: () => navigate("/app/tax-exempt/new"),
                  }}
                >
                  <p>
                    Create rules to apply tax exemption to customer groups and
                    validate VAT IDs on the cart.
                  </p>
                </EmptyState>
              </Card>
            )}
          </Layout.Section>
        </Layout>
      </Box>

      {!dismissSyncNotice && (
        <Box paddingBlockEnd="300">
          <Banner
            title="Notice"
            onDismiss={() => setDismissSyncNotice(true)}
            tone="info"
          >
            If you have changed the Taxes and Duties settings on Shopify Admin,
            click Sync now. We cannot track the changes automatically.
            <Box paddingBlockStart="200">
              <Button
                size="slim"
                onClick={handleSyncNow}
                loading={syncFetcher.state === "submitting"}
              >
                Sync now
              </Button>
            </Box>
          </Banner>
        </Box>
      )}
    </Page>
  );
}
