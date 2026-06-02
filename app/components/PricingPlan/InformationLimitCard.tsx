import { useLoaderData } from "@remix-run/react";
import { Box, Card, Icon, InlineStack, Text } from "@shopify/polaris";
import { PlanFilledIcon } from "@shopify/polaris-icons";

export default function InformationLimitCard() {
  const { totalActiveB2BPricingSettings, totalActiveRegistrationForms } =
    useLoaderData<any>();

  return (
    <Card roundedAbove="xs">
      <InlineStack gap="100" align="start" blockAlign="center">
        <Box>
          <Icon source={PlanFilledIcon} />
        </Box>
        <Text as="p" variant="bodyMd">
          You're currently on <b className="font-[550]">Free Plan</b> with{" "}
          {Math.min(1, totalActiveB2BPricingSettings)}/1 pricing rule and{" "}
          {Math.min(1, totalActiveRegistrationForms)}/1 registration form in use
        </Text>
      </InlineStack>
    </Card>
  );
}
