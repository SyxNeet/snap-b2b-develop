import { Card, EmptyState } from "@shopify/polaris";

export function EmptyPriceList() {
  return (
    <Card roundedAbove="xs">
      <EmptyState
        heading="No Price rule in the list"
        image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
      >
        <p>Create your first customized pricing for your B2B customers.</p>
      </EmptyState>
    </Card>
  );
}
