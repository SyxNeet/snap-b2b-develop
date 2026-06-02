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
import { AppSubscription } from "~/interfaces/merchant";

interface Props {
  onActivePlan: () => void;
  active?: boolean;
  isLoading?: boolean;
  appSubscriptions: AppSubscription;
  hasDowngradeYearly: boolean;
}

const MonthlyPlanCard = (props: Props) => {
  const discount =
    props.appSubscriptions?.lineItems[0].plan.pricingDetails?.discount;
  return (
    <div className="@[480px]/PricingCard:hover:scale-[1.03] hover:shadow-xl transition-all duration-300 rounded-xl border border-solid border-[#007457] bg-[#007457] px-[2px] pb-[2px] shadow-card">
      <p className="text-[12px] font-[550] leading-[16px] text-[#ffffff] py-[6px] text-center">
        Special Offer
      </p>

      <Card roundedAbove="xs" padding="500">
        <BlockStack gap="500">
          <Box minHeight="92px">
            <BlockStack gap="300">
              <InlineStack gap="100" blockAlign="center" align="start">
                <Text as="h2" variant="headingLg">
                  Essential Monthly
                </Text>
                {discount &&
                  props.appSubscriptions?.name == "Essential Monthly" && (
                    <Badge tone="info">Sale 30%</Badge>
                  )}
              </InlineStack>
              <BlockStack gap="100">
                <InlineStack
                  gap="100"
                  blockAlign="end"
                  align="start"
                  wrap={false}
                >
                  {discount &&
                  props.appSubscriptions?.name == "Essential Monthly" ? (
                    <div className="flex items-center gap-2">
                      <Text as="p" variant="headingLg" tone="subdued">
                        <s>$14.99</s>
                      </Text>
                      <Text as="p" variant="headingLg">
                        $10.49
                      </Text>
                    </div>
                  ) : (
                    <Text as="p" variant="headingLg">
                      $14.99
                    </Text>
                  )}
                  <Text as="p" variant="bodyMd" tone="subdued">
                    /month
                  </Text>
                </InlineStack>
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
              {props?.appSubscriptions?.name == "Annual Saver" &&
              !props.hasDowngradeYearly
                ? "Contact us to downgrade"
                : " Go monthly"}
            </Button>
          )}
        </BlockStack>
      </Card>
    </div>
  );
};

export default MonthlyPlanCard;
