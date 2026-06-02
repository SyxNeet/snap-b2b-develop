import { useNavigate } from "@remix-run/react";
import {
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  InlineGrid,
  Text,
} from "@shopify/polaris";

export const OrderLimitCard = () => {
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
              className="w-full h-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500 bg-[#f1f1f1] sm:h-auto sm:aspect-[294.81/156]"
              src="https://cdn.shopify.com/s/files/1/0907/2430/3143/files/order_limit_thumbnail.svg?v=1759891545"
              alt="ShippingRule"
            />
          </div>

          <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Order limit
              </Text>

              <Text as="p" variant="bodyMd">
                Set order limits to manage buyer purchase thresholds
              </Text>
            </BlockStack>

            <ButtonGroup>
              <Button
                variant="primary"
                onClick={() => {
                  navigate("/app/order/order-limit/new");
                }}
              >
                Add new order limit
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  navigate("/app/order/order-limit/list");
                }}
              >
                Manage order limit list
              </Button>
            </ButtonGroup>
          </div>
        </InlineGrid>
      </Card>
    </div>
  );
};
