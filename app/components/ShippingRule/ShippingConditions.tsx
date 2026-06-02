import { Bleed, BlockStack, Card, Divider, Text } from "@shopify/polaris";
import ConditionsBaseOn from "./ShippingConditions/ConditionsBaseOn";
import RateRange from "./ShippingConditions/RateRange";

interface ShippingConditionsProps {
  rateRangesRef: React.RefObject<HTMLDivElement>;
}

const ShippingConditions = (props: ShippingConditionsProps) => {
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">
          Shipping conditions
        </Text>

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <ConditionsBaseOn />

        <Bleed marginInline="400">
          <Divider />
        </Bleed>

        <RateRange rateRangesRef={props.rateRangesRef} />
      </BlockStack>
    </Card>
  );
};

export default ShippingConditions;
