import "@shopify/ui-extensions/preact";
import type {} from "@shopify/ui-extensions/admin.draft-order-details.action.render";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

export default async function () {
  render(<App />, document.body);
}

function App() {
  const { close, data } = shopify;
  const orderId = data.selected[0]?.id;

  const [fetcherData, setFetcherData] = useState<{
    success?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchPricingSettings() {
      try {
        const response = await fetch("/api/apply-b2b-draft-order", {
          method: "POST",
          body: JSON.stringify({ id: orderId }),
        });
        const json = await response.json();
        if (!cancelled) setFetcherData(json);
      } catch (error) {
        console.error("Error fetching pricing settings", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchPricingSettings();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const draftOrderNumericId = orderId?.split("/").pop() ?? "";

  return (
    <s-admin-action heading="Apply B2B Pricing" loading={loading}>
      <s-stack direction="block" gap="base">
        {!loading && fetcherData?.success ? (
          <s-banner heading="B2B Pricing applied" tone="success">
            <s-link
              href={`shopify:admin/draft_orders/${draftOrderNumericId}`}
            >
              Refresh draft order
            </s-link>
          </s-banner>
        ) : null}
        {!loading && fetcherData && !fetcherData.success ? (
          <s-banner heading="B2B Pricing apply fail" tone="critical" />
        ) : null}
        {!loading ? (
          <s-text>
            If you encounter any issues with a manual order, please reach out
            to us at{" "}
            <s-link href="mailto:help@wizzcommerce.io">help@wizzcommerce.io</s-link>
          </s-text>
        ) : null}
      </s-stack>
      <s-button
        slot="secondary-actions"
        variant="secondary"
        disabled={loading}
        onClick={() => {
          close();
        }}
      >
        Close
      </s-button>
    </s-admin-action>
  );
}