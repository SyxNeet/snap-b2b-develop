import {
  useLoaderData,
  useNavigation,
  useSearchParams,
  useSubmit,
} from "@remix-run/react";
import {
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineStack,
  Layout,
  Text,
  Tooltip,
} from "@shopify/polaris";
import {
  CheckCircleIcon,
  DiscountIcon,
  InfoIcon,
  LockIcon,
  MegaphoneIcon,
  ReceiptDollarIcon,
  SettingsIcon,
  SocialPostIcon,
  StarIcon,
} from "@shopify/polaris-icons";
import { cn } from "~/lib/utils";
import { EARLY_BIRD_USER } from "~/routes/app.app-plan";
import CountdownTimer from "./CountdownTimer";

export function LegacyUserPricingPlan() {
  const loaderData = useLoaderData<any>();
  const activeSubscription = loaderData.appSubscriptions[0];
  const submit = useSubmit();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();

  const isTest = searchParams.get("isTest") === "true";

  const handleLockInRate = () => {
    const formData = new FormData();
    formData.append("action", "lockInRate");
    submit(formData, {
      method: "post",
    });
  };

  const handleCancelPlan = () => {
    const formData = new FormData();
    formData.append("action", "cancel-plan");
    submit(formData, {
      method: "post",
    });
  };

  return (
    <Layout>
      {!loaderData.hasActivePayment && (
        <Layout.Section>
          <Card roundedAbove="xs">
            <BlockStack gap="100">
              <Text as="h2" variant="headingSm">
                You're currently on Premium Trial 🎉
              </Text>

              <Text as="p" variant="bodySm" tone="subdued">
                Enjoy all Premium features FREE for the next{" "}
                {Math.max(
                  0,
                  Math.ceil(
                    (new Date(
                      new Date(loaderData.paidPlanDeployDate).getTime() +
                        30 * 24 * 60 * 60 * 1000,
                    ).getTime() -
                      new Date().getTime()) /
                      (24 * 60 * 60 * 1000),
                  ),
                )}{" "}
                days
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>
      )}

      {loaderData.paidPlanDeployDate ? (
        <Layout.Section>
          <div className="@container/PricingCard pt-[8px]">
            <div
              className={cn({
                "@[480px]/PricingCard:hover:scale-[1.01] shadow-card hover:shadow-xl transition-all duration-300 rounded-xl border border-solid border-[#007457] bg-[#007457] px-[2px] pb-[2px]":
                  loaderData.hasActivePayment === false,
              })}
            >
              {loaderData.hasActivePayment === false && (
                <CountdownTimer
                  endDate={new Date(
                    new Date(loaderData.paidPlanDeployDate).getTime() +
                      30 * 24 * 60 * 60 * 1000,
                  ).toISOString()}
                  onComplete={() => {}}
                />
              )}

              <Card roundedAbove="xs" padding="500">
                <BlockStack gap="500">
                  <InlineStack
                    gap="200"
                    blockAlign="center"
                    align="start"
                    wrap={false}
                  >
                    <div className="w-fit h-fit p-2 bg-[#F7F7F7] rounded-full">
                      <Icon source={StarIcon} tone="base" />
                    </div>

                    <BlockStack gap="0">
                      <InlineStack
                        gap="100"
                        blockAlign="center"
                        align="start"
                        wrap={false}
                      >
                        <Text as="p" variant="bodyLg" fontWeight="medium">
                          Complete Premium features
                        </Text>

                        <div className="flex">
                          <Tooltip
                            padding="400"
                            width="wide"
                            content={
                              <BlockStack gap="300">
                                <Text as="p" variant="headingSm">
                                  What you'll get:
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
                                    <Text
                                      as="p"
                                      variant="bodyMd"
                                      fontWeight="medium"
                                    >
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
                                    <Text
                                      as="p"
                                      variant="bodyMd"
                                      fontWeight="medium"
                                    >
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
                                    <Text
                                      as="p"
                                      variant="bodyMd"
                                      fontWeight="medium"
                                    >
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
                                    <Text
                                      as="p"
                                      variant="bodyMd"
                                      fontWeight="medium"
                                    >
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
                                    <Text
                                      as="p"
                                      variant="bodyMd"
                                      fontWeight="medium"
                                    >
                                      Live chat support (High priority)
                                    </Text>
                                  </InlineStack>
                                </BlockStack>
                              </BlockStack>
                            }
                          >
                            <Icon source={InfoIcon} tone="subdued" />
                          </Tooltip>
                        </div>
                      </InlineStack>

                      <Text as="p" variant="bodyMd" tone="subdued">
                        Unlimited features and advanced configuration
                      </Text>
                    </BlockStack>
                  </InlineStack>

                  <InlineStack
                    gap="200"
                    blockAlign="center"
                    align="start"
                    wrap={false}
                  >
                    <div className="w-fit h-fit p-2 bg-[#F7F7F7] rounded-full">
                      <Icon source={DiscountIcon} tone="base" />
                    </div>

                    <BlockStack gap="0">
                      <Text as="p" variant="bodyLg" fontWeight="medium">
                        50% Discount for 12 months
                      </Text>
                      <Text as="p" variant="bodyMd" tone="subdued">
                        Half off the regular price after your free trial ends
                      </Text>
                    </BlockStack>
                  </InlineStack>

                  <InlineStack
                    gap="200"
                    blockAlign="center"
                    align="start"
                    wrap={false}
                  >
                    <div className="w-fit h-fit p-2 bg-[#F7F7F7] rounded-full">
                      <Icon source={ReceiptDollarIcon} tone="base" />
                    </div>

                    <BlockStack gap="0">
                      <Text as="p" variant="bodyLg" fontWeight="medium">
                        Monthly billing option
                      </Text>
                      <Text as="p" variant="bodyMd" tone="subdued">
                        No annual commitment required
                      </Text>
                    </BlockStack>
                  </InlineStack>

                  <Divider />

                  <Card background="bg-surface-tertiary" roundedAbove="xs">
                    <BlockStack gap="300">
                      <InlineStack
                        gap="200"
                        blockAlign="center"
                        align="space-between"
                      >
                        <Text as="p" variant="bodySm" tone="subdued">
                          Monthly price:
                        </Text>

                        <InlineStack gap="200" blockAlign="end" align="start">
                          <Text
                            as="p"
                            variant="bodyMd"
                            fontWeight="medium"
                            tone="disabled"
                            textDecorationLine="line-through"
                          >
                            $14.99
                          </Text>
                          <Text as="p" variant="headingLg">
                            $7.49
                          </Text>
                        </InlineStack>
                      </InlineStack>

                      <InlineStack
                        gap="200"
                        blockAlign="center"
                        align="space-between"
                      >
                        <Text as="p" variant="bodySm" tone="subdued">
                          First payment due:
                        </Text>
                        <Text as="p" variant="headingSm">
                          After free trial ends
                        </Text>
                      </InlineStack>
                    </BlockStack>
                  </Card>

                  <BlockStack gap="200">
                    {activeSubscription?.name === EARLY_BIRD_USER ? (
                      <>
                        <Button
                          variant="secondary"
                          size="large"
                          fullWidth
                          disabled
                        >
                          Current plan
                        </Button>
                        {isTest && (
                          <Button
                            variant="secondary"
                            size="large"
                            onClick={handleCancelPlan}
                            loading={
                              navigation.state !== "idle" &&
                              navigation.formData?.get("action") ===
                                "cancel-plan"
                            }
                          >
                            Switch to Free plan
                          </Button>
                        )}
                      </>
                    ) : (
                      <Button
                        variant="primary"
                        size="large"
                        fullWidth
                        loading={
                          navigation.state !== "idle" &&
                          navigation.formData?.get("action") === "lockInRate"
                        }
                        onClick={handleLockInRate}
                      >
                        Lock in this rate
                      </Button>
                    )}

                    <Text
                      as="p"
                      variant="bodySm"
                      tone="subdued"
                      alignment="center"
                    >
                      No credit card required now. We'll remind you before your
                      free trial ends
                    </Text>
                  </BlockStack>
                </BlockStack>
              </Card>
            </div>
          </div>
        </Layout.Section>
      ) : (
        <h1>Please setup paid plan deploy date</h1>
      )}
    </Layout>
  );
}
