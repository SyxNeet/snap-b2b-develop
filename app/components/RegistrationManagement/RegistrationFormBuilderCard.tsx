import { useNavigate } from "@remix-run/react";
import { BlockStack, Button, ButtonGroup, Text } from "@shopify/polaris";

export const RegistrationFormBuilderCard = () => {
  const navigate = useNavigate();

  return (
    <>
      <div className="flex h-full overflow-hidden">
        <img
          className="w-full h-full object-cover object-center group-hover:scale-[1.03] group-hover:transition-transform group-hover:duration-500"
          src="/svg/registration-form-builder.svg"
          alt="StrategyProductBasedVolumeOffer"
        />
      </div>

      <div className="flex flex-col h-full justify-between p-4 gap-8 sm:gap-9 md:gap-12">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Registration form builder
          </Text>

          <Text as="p" variant="bodyMd">
            Build B2B registration form, embed in your store
          </Text>
        </BlockStack>

        <ButtonGroup>
          <Button
            variant="primary"
            onClick={() => {
              navigate("/app/registration/template", {
                state: {
                  previousPath: "/app/registration",
                },
              });
            }}
          >
            Create form
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              navigate("/app/registration/forms");
            }}
          >
            Manage form
          </Button>
        </ButtonGroup>
      </div>
    </>
  );
};
