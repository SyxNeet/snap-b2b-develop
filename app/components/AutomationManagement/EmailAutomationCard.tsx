import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { BlockStack, Button, ButtonGroup, Text } from "@shopify/polaris";
import { useField } from "@shopify/react-form";
import { IntegrateKlaviyoModal } from "./IntegrateKlaviyoModal";

export const EmailAutomationCard = () => {
  const navigate = useNavigate();
  const { klaviyoApiKey } = useLoaderData();
  const fetcher = useFetcher();
  const showIntegrateKlaviyoModal = useField(false);

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <img
          className="w-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500"
          src="/svg/email-automation.svg"
          alt="StrategyProductBasedVolumeOffer"
        />
      </div>

      <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Email automation
          </Text>

          <Text as="p" variant="bodyMd">
            Set up automated emails to inform your B2B customers
          </Text>
        </BlockStack>

        <ButtonGroup>
          <Button
            variant="primary"
            onClick={() => {
              navigate("/app/automation/email-campaign");
            }}
          >
            Set up automated email
          </Button>
          {klaviyoApiKey ? (
            <Button
              loading={fetcher.state !== "idle"}
              variant="secondary"
              tone="critical"
              onClick={() => {
                fetcher.submit(
                  {
                    _action: "disconnect",
                  },
                  {
                    method: "post",
                    encType: "application/json",
                    action: "/app/automation",
                  },
                );
              }}
            >
              Disconnect with Klaviyo
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                showIntegrateKlaviyoModal.onChange(true);
              }}
            >
              Integrate with Klaviyo
            </Button>
          )}
        </ButtonGroup>
      </div>

      {showIntegrateKlaviyoModal.value && (
        <IntegrateKlaviyoModal
          onClose={() => {
            showIntegrateKlaviyoModal.onChange(false);
          }}
        />
      )}
    </>
  );
};
