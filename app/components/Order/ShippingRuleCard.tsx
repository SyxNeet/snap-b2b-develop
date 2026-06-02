import { useNavigate } from "@remix-run/react";
import {
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  InlineGrid,
  Text,
} from "@shopify/polaris";

export const ShippingRuleCard = () => {
  const navigate = useNavigate();

  return (
    <div className="group hover:drop-shadow-xl transition-all duration-500">
      <Card roundedAbove="xs" padding="0">
        <InlineGrid
          gap={{ xs: "0", sm: "0", md: "0", lg: "0", xl: "0" }}
          columns={{
            xs: 1,
            md: "2.5fr 4fr",
            lg: "1.35fr 3fr",
          }}
        >
          <div className="flex h-full overflow-hidden">
            <img
              className="w-full h-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500 bg-[#f1f1f1]"
              src="https://cdn.shopify.com/s/files/1/0584/0954/9901/files/ShippingRateRule.svg?v=1750228982"
              alt="ShippingRule"
            />
          </div>

          <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Shipping rule
              </Text>

              <Text as="p" variant="bodyMd">
                Set shipping rates based on order amount/quantity/weight
              </Text>
            </BlockStack>

            <ButtonGroup>
              <Button
                variant="primary"
                onClick={() => {
                  navigate("/app/shipping-rules");
                }}
              >
                Configuration
              </Button>
            </ButtonGroup>
          </div>
        </InlineGrid>
      </Card>
    </div>
  );
};
