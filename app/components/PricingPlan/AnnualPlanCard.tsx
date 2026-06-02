import {
  Badge,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineStack,
  Text,
} from "@shopify/polaris";
import {
  CheckCircleIcon,
  ConfettiIcon,
  LockIcon,
  MegaphoneIcon,
  SettingsIcon,
  SocialPostIcon,
} from "@shopify/polaris-icons";

interface Props {
  onActivePlan: () => void;
  active?: boolean;
  isLoading?: boolean;
}

const AnnualPlanCard = (props: Props) => {
  return (
    <div className="@[480px]/PricingCard:hover:scale-[1.03] hover:shadow-xl transition-all duration-300 rounded-xl">
      <Card roundedAbove="xs" padding="500">
        <BlockStack gap="500">
          <Box minHeight="92px">
            <BlockStack gap="300">
              <InlineStack gap="100" blockAlign="center" align="start">
                <Text as="h2" variant="headingLg">
                  Annual Saver
                </Text>

                <Badge tone="info">Sale 30%</Badge>
              </InlineStack>

              <BlockStack gap="100">
                <InlineStack
                  gap="050"
                  blockAlign="end"
                  align="start"
                  wrap={false}
                >
                  <Text as="p" variant="headingLg">
                    $125.92
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    /year
                  </Text>
                </InlineStack>

                <Text as="p" variant="bodyMd" tone="subdued">
                  <s>$179.88</s> Only $10.49/month
                </Text>
              </BlockStack>
            </BlockStack>
          </Box>

          <Divider />

          <Box minHeight="156px">
            <BlockStack gap="300">
              <Text as="h3" variant="headingSm">
                Everything in Free, plus:
              </Text>

              <BlockStack gap="150">
                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={CheckCircleIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Unlimited features
                  </Text>
                </InlineStack>

                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={MegaphoneIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Build multiple custom forms
                  </Text>
                </InlineStack>

                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={LockIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Hide product prices from visitors
                  </Text>
                </InlineStack>

                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={SettingsIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Advanced configuration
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
                    Live chat support (High priority)
                  </Text>
                </InlineStack>
                <InlineStack
                  gap="200"
                  align="start"
                  blockAlign="center"
                  wrap={false}
                >
                  <Box>
                    <Icon source={ConfettiIcon} />
                  </Box>
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    7-day free trial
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
              variant="primary"
              size="large"
              onClick={props.onActivePlan}
              loading={props.isLoading}
            >
              Go yearly
            </Button>
          )}
        </BlockStack>
      </Card>
    </div>
  );
};

export default AnnualPlanCard;
