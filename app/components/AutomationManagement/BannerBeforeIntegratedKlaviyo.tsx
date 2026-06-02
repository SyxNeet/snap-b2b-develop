import {
  BlockStack,
  Card,
  InlineStack,
  ProgressBar,
  Text,
  Tooltip,
} from "@shopify/polaris";
import { getEmailLimit } from "~/utils/helper";

const BannerBeforeIntegratedKlaviyo = ({
  emailCount,
  showIntegrateKlaviyoModal,
  subscriptionPlan,
}: {
  emailCount: number;
  showIntegrateKlaviyoModal: any;
  subscriptionPlan: string;
}) => {
  const emailLimit = getEmailLimit(subscriptionPlan);

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="400">
        <InlineStack gap="200" blockAlign="center">
          <Text as="p" variant="headingLg">
            {emailLimit}
          </Text>
          <Text as="p" variant="bodySm" fontWeight="medium">
            Email allowance per month
          </Text>
        </InlineStack>

        <ProgressBar
          progress={Math.min(100, (emailCount / emailLimit) * 100)}
          size="small"
          tone="highlight"
          animated={true}
        />

        <InlineStack gap="200" align="space-between">
          <InlineStack gap="600">
            <BlockStack gap="100">
              <Text as="p" variant="bodySm" fontWeight="medium" tone="subdued">
                Used
              </Text>
              <InlineStack gap="100" blockAlign="center">
                <span className="w-[10px] h-[10px] rounded-sm bg-[#91D0FF]"></span>
                <Text as="span" variant="bodyLg" fontWeight="medium">
                  {Math.min(emailCount, emailLimit)}
                </Text>
              </InlineStack>
            </BlockStack>

            <BlockStack gap="100">
              <Text as="p" variant="bodySm" fontWeight="medium" tone="subdued">
                Unused
              </Text>
              <InlineStack gap="100" blockAlign="center">
                <span className="w-[10px] h-[10px] rounded-sm bg-[#CCCCCC]"></span>
                <Text as="span" variant="bodyLg" fontWeight="medium">
                  {Math.max(0, emailLimit - emailCount)}
                </Text>
              </InlineStack>
            </BlockStack>
          </InlineStack>

          <Tooltip
            content="Please integrate with other email marketing tool to send more"
            preferredPosition="above"
            activatorWrapper="div"
          >
            <button
              className="flex text-[13px] font-[550] leading-5 text-[#005BD3] hover:underline outline-none bg-none border-none"
              onClick={() => showIntegrateKlaviyoModal.onChange(true)}
            >
              Unlock more emails
            </button>
          </Tooltip>
        </InlineStack>
      </BlockStack>
    </Card>
  );
};

export default BannerBeforeIntegratedKlaviyo;
