import { useNavigate } from "@remix-run/react";
import { BlockStack, Button, ButtonGroup, Text } from "@shopify/polaris";

export const IntegrateFlowCard = () => {
  const navigate = useNavigate();

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <img
          className="w-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500"
          src="/svg/integrate-flow.svg"
          alt="StrategyProductBasedVolumeOffer"
        />
      </div>

      <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
        <BlockStack gap="200">
          <Text as="h2" variant="headingSm">
            Integrate with Shopify Flow
          </Text>

          <Text as="p" variant="bodySm">
            Set up automated workflow with Shopify Flow: auto tag B2B order,
            auto send email,...
          </Text>
        </BlockStack>

        <ButtonGroup>
          <Button
            variant="primary"
            onClick={() => {
              navigate("/app/automation/templates");
            }}
          >
            Create automated Flow
          </Button>
        </ButtonGroup>
      </div>
    </>
  );
};
