import {
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { NoteIcon, SocialPostIcon, TaxIcon } from "@shopify/polaris-icons";
import { AppSubscription } from "~/interfaces/merchant";

interface Props {
  onActivePlan: () => void;
  active?: boolean;
  isLoading?: boolean;
  appSubscriptions: AppSubscription;
  hasDowngradeYearly: boolean;
}

const FreePlanCard = (props: Props) => {
  return (
    <div className="@[480px]/PricingCard:hover:scale-[1.03] hover:shadow-xl transition-all duration-300 rounded-xl">
      <Card roundedAbove="xs" padding="500">
        <BlockStack gap="500">
          <Box minHeight="92px">
            <BlockStack gap="300">
              <Text as="h2" variant="headingLg">
                Free
              </Text>
              <InlineStack
                gap="050"
                blockAlign="end"
                align="start"
                wrap={false}
              >
                <Text as="p" variant="headingLg">
                  $0
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  /month
                </Text>
              </InlineStack>
            </BlockStack>
          </Box>

          <Divider />

          <Box minHeight="156px">
            <BlockStack gap="300">
              <Text as="h3" variant="headingSm">
                Free plan include:
              </Text>

              <BlockStack gap="150">
                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={TaxIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    1 pricing rule
                  </Text>
                </InlineStack>

                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={NoteIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    1 registration form
                  </Text>
                </InlineStack>

                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={SocialPostIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Live chat support
                  </Text>
                </InlineStack>
              </BlockStack>
            </BlockStack>
          </Box>

          {props.active ? (
            <Button
              variant="secondary"
              size="large"
              disabled
              onClick={() => {}}
            >
              Your current plan
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="large"
              onClick={props.onActivePlan}
              loading={props.isLoading}
            >
              {props?.appSubscriptions?.name == "Annual Saver" &&
              !props.hasDowngradeYearly
                ? "Contact us to downgrade"
                : " Switch to Free plan"}
            </Button>
          )}
        </BlockStack>
      </Card>
    </div>
  );
};

export default FreePlanCard;
