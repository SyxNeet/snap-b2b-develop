import { useNavigate } from "@remix-run/react";
import {
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  InlineGrid,
  Text,
} from "@shopify/polaris";

export const AutoTagCard = () => {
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
              src="https://cdn.shopify.com/s/files/1/0907/2430/3143/files/auto-tag-thumb.png?v=1758091850"
              alt="ShippingRule"
            />
          </div>

          <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Auto tag
              </Text>

              <Text as="p" variant="bodyMd">
                Automate customer & order tags with smart rules — save time,
                stay consistent
              </Text>
            </BlockStack>

            <ButtonGroup>
              <Button
                variant="primary"
                onClick={() => {
                  navigate("/app/auto-tag/new");
                }}
              >
                Create rule
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  navigate("/app/auto-tag/list");
                }}
              >
                Manage auto tag rules
              </Button>
            </ButtonGroup>
          </div>
        </InlineGrid>
      </Card>
    </div>
  );
};
