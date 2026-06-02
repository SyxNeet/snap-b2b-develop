import type { MetaFunction } from "@remix-run/node";
import { BlockStack, Box, Layout, Page } from "@shopify/polaris";
import { AutoTagCard } from "~/components/Order/AutoTagCard";
import { NetTermsCard } from "~/components/Order/NetTermsCard";
import { OrderLimitCard } from "~/components/Order/OrderLimitCard";
import { ShippingRuleCard } from "~/components/Order/ShippingRuleCard";

export const meta: MetaFunction = () => {
  return [{ title: "Order" }];
};
export default function Order() {
  return (
    <Page title="Order">
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              <NetTermsCard />
              <ShippingRuleCard />
              <AutoTagCard />
              <OrderLimitCard />
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
