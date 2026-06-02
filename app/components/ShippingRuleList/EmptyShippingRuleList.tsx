import { Card, EmptyState } from "@shopify/polaris";

export default function EmptyShippingRuleList() {
  return (
    <Card roundedAbove="xs">
      <EmptyState
        heading="No Shipping rule in the list"
        image="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/EmptyStateBanner.svg?v=1749000349"
      >
        <p>Create your first shipping rule for your B2B customers</p>
      </EmptyState>
    </Card>
  );
}
