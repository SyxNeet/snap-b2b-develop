import { useNavigate } from "@remix-run/react";
import { BlockStack, Button, ButtonGroup, Text } from "@shopify/polaris";

export const RegistrationManagementCard = () => {
  const navigate = useNavigate();

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <img
          className="w-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500"
          src="/svg/registration-management.svg"
          alt="StrategyProductBasedVolumeOffer"
        />
      </div>

      <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Registration management
          </Text>

          <Text as="p" variant="bodyMd">
            Manage, review B2B registration request. Approve, reject B2B
            customers
          </Text>
        </BlockStack>

        <ButtonGroup>
          <Button
            variant="primary"
            onClick={() => {
              navigate("/app/registration/registration-list");
            }}
          >
            Manage registration list
          </Button>
        </ButtonGroup>
      </div>
    </>
  );
};
