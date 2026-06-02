import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { json, useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  ActiveDatesCard,
  AppProvider as DiscountProvider,
} from "@shopify/discount-app-components";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { AlertTriangleIcon } from "@shopify/polaris-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ApplyCustomer } from "~/components/PriceSettingB2B/AppliedCustomers/AppliedCustomers";
import { Markets } from "~/components/PriceSettingB2B/Markets/Markets";
import { PriceDisplay } from "~/components/PriceSettingB2B/PriceDisplay";
import { PriceRuleName } from "~/components/PriceSettingB2B/PriceRuleName";
import { SetB2BPricing } from "~/components/PriceSettingB2B/SetB2BPricing/SetB2BPricing";
import {
  countVariantsInCampaign,
  createB2BPricingSetting,
  getActiveScheduleB2BPricingSettings,
  getB2BPricingSettingById,
  hydrateApplyProductValuePrices,
  hydrateB2bPriceListProductStatus,
  updateB2BPricingConfigurations,
  updateB2BPricingSetting,
  validateVariantAddition,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import { getActiveSubscription } from "~/services/pricing-plan.server";
import { authenticate } from "~/services/shopify.server";
import { DUPLICATE_NAME_ERROR, SAVE_BAR_ID } from "~/utils/constants";
import type { B2BPricingSetting } from "~/utils/interface";

const BACK_URL = "/app/price/list";
const AFTER_SAVE_URL = "/app/price/list";

const getGraphqlData = async (graphql: any) => {
  const response = await graphql(`
    query shopInfo {
      shop {
        currencyCode
        timezoneAbbreviation
        ianaTimezone
      }
      currentAppInstallation {
        activeSubscriptions {
          id
          name
          status
        }
      }
    }
  `);

  const data = await response.json();

  return data;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  const b2bSettingId = params["*"];
  const isDuplicate = b2bSettingId?.includes("duplicate");

  // Fetch common data in parallel
  const [graphqlData] = await Promise.all([getGraphqlData(admin.graphql)]);

  // Extract shop data once
  const { shop, currentAppInstallation } = graphqlData.data;
  const baseResponse = {
    shopCurrencyCode: shop.currencyCode,

    timezoneAbbreviation: shop.timezoneAbbreviation,
    ianaTimezone: shop.ianaTimezone,
    activeSubscription: currentAppInstallation.activeSubscriptions[0],
  };

  // Handle setting-specific data if ID exists
  if (b2bSettingId) {
    const id = isDuplicate ? b2bSettingId.split("/")[0] : b2bSettingId;
    let setting = await getB2BPricingSettingById(session.shop, parseInt(id));

    // [Legacy] Hydrate variant prices so form calculation uses current Shopify prices (same as Price column)
    if (
      setting &&
      setting.b2bPricingType === "PRICE_RULE" &&
      setting.applyProductType === "SPECIFIC_PRODUCTS" &&
      Array.isArray(setting.applyProductValue) &&
      setting.applyProductValue.length > 0
    ) {
      let applyProductValue = await hydrateApplyProductValuePrices(
        admin.graphql,
        setting.applyProductValue,
      );
      applyProductValue = await hydrateB2bPriceListProductStatus(
        admin.graphql,
        applyProductValue,
      );
      setting = {
        ...setting,
        applyProductValue,
      };
    }

    if (
      setting?.b2bPricingType === "PRICE_LIST" &&
      Array.isArray(setting.b2bPricingSetting)
    ) {
      const productIds: string[] = (setting.b2bPricingSetting as any[])
        .map((p: any) => p.id)
        .filter(Boolean);
      if (productIds.length > 0) {
        try {
          // Shopify nodes() accepts max 250 IDs per call
          const CHUNK = 250;
          const imageMap = new Map<string, string>();
          const statusMap = new Map<string, string>();
          for (let i = 0; i < productIds.length; i += CHUNK) {
            const batch = productIds.slice(i, i + CHUNK);
            const gqlResponse = await admin.graphql(
              `
              query productImagesAndStatus($ids: [ID!]!) {
                nodes(ids: $ids) {
                  ... on Product {
                    id
                    status
                    featuredImage { url }
                  }
                }
              }
            `,
              { variables: { ids: batch } },
            );
            const gqlData = await gqlResponse.json();
            for (const node of gqlData?.data?.nodes ?? []) {
              if (node?.id) {
                if (node?.featuredImage?.url) {
                  imageMap.set(node.id, node.featuredImage.url);
                }
                if (node?.status != null) {
                  statusMap.set(node.id, node.status);
                }
              }
            }
          }
          (setting as any).b2bPricingSetting = (
            setting.b2bPricingSetting as any[]
          ).map((p: any) => ({
            ...p,
            status: statusMap.get(p.id) ?? p.status,
            images: imageMap.has(p.id)
              ? [{ id: p.id, originalSrc: imageMap.get(p.id) }]
              : (p.images ?? []),
          }));
        } catch (imgErr) {
          console.warn("[B2B Edit] Failed to fetch product images:", imgErr);
        }
      }
    }

    return {
      ...baseResponse,
      setting,
      _action: isDuplicate ? "duplicate" : "update",
    };
  }

  return baseResponse;
}

export const meta: MetaFunction = () => {
  return [{ title: "B2B-pricing" }];
};

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);

  const { data, action } = await request.json();
  const b2bSettingId = data.id;

  const response: {
    data: any;
    error: string | null;
    success: boolean;
    showGuide: boolean;
    message: string;
    warning?: string;
  } = {
    data: null,
    error: null,
    success: true,
    showGuide: false,
    message: "Setting saved",
  };

  try {
    // Check subscription limits once for all operations that require it
    const requiresSubscriptionCheck =
      !b2bSettingId || // Creating new setting
      action === "update" ||
      action === "duplicate" ||
      (action === "update-status" && data.status === "Active");

    if (requiresSubscriptionCheck) {
      const activeSubscription = await getActiveSubscription(admin.graphql);

      if (
        activeSubscription.currentAppInstallation.activeSubscriptions.length ===
        0
      ) {
        const merchant = await prisma.merchant.findFirst({
          where: {
            shop: session.shop,
          },
        });

        if (merchant?.subscriptionPlan === "freeV0") {
          const totalActiveScheduledCount = (
            await getActiveScheduleB2BPricingSettings(
              session.shop,
              action === "duplicate" ? undefined : b2bSettingId,
            )
          ).length;

          // Khi tạo mới setting và đã có setting active, không được phép tạo
          if (
            (!b2bSettingId || action === "duplicate") &&
            totalActiveScheduledCount > 0
          ) {
            throw new Error("LIMIT_SUBSCRIPTION_REACHED");
          }

          if (totalActiveScheduledCount >= 1) {
            throw new Error("LIMIT_SUBSCRIPTION_REACHED");
          }
        }
      }
    }

    // Validate variant capacity for PRICE_LIST campaigns that will be active
    const willBeActive =
      !data.endDate || new Date(data.endDate) > new Date();

    if (willBeActive && data.b2bPricingType === "PRICE_LIST") {
      const newVariantCount = countVariantsInCampaign(data);

      // For update: exclude current campaign from count
      const validation = await validateVariantAddition(
        session.shop,
        newVariantCount,
        b2bSettingId && action === "update" ? parseInt(b2bSettingId) : undefined,
      );

      if (!validation.canActivate) {
        response.success = false;
        response.error = "VARIANT_LIMIT_EXCEEDED";
        response.message = validation.message || "Variant limit exceeded";
        return json(response, { status: 400 });
      }

      if (validation.showWarning) {
        response.warning = validation.message || undefined;
      }
    }

    // Handle different action types
    if (b2bSettingId && action === "update") {
      await updateB2BPricingSetting(parseInt(b2bSettingId), data, session.shop);
    } else if (b2bSettingId && action === "update-status") {
      await handleStatusUpdate(b2bSettingId, data, response);
    } else {
      // Create new pricing setting
      delete data.id;
      const existingSetting = await prisma.settingB2BPricing.findFirst({
        where: {
          shop: session.shop,
          settingB2BPricingType: {
            not: "QUANTITY_BREAK",
          },
        },
      });
      if (!existingSetting) {
        response.showGuide = true;
      }
      await createB2BPricingSetting(data, session.shop);
    }

    // Update B2B pricing configurations
    await updateB2BPricingConfigurations(session.shop, admin.graphql);
  } catch (error) {
    console.error("app.price.setting.b2b-pricing.$.tsx", error);
    response.success = false;
    response.error = (error as any)?.message;
  }

  return json(response, {
    status: response.success ? 200 : 400,
  });
}

// Helper function to handle status updates
async function handleStatusUpdate(
  b2bSettingId: number,
  data: any,
  response: any,
) {
  const status = data.status as "Active" | "Deactivate";
  const startDate = data.startDate;

  const updateObj = {
    startDate: status === "Active" ? startDate : new Date().toISOString(),
    endDate: status === "Active" ? null : new Date().toISOString(),
  };

  await prisma.settingB2BPricing.update({
    where: { id: b2bSettingId },
    data: updateObj,
  });

  response.message =
    status === "Active" ? "Pricing activated" : "Pricing deactivated";
}

const initFormFactory = (
  setting: any,
  _action: "duplicate" | "update",
  startDate: Date,
) => {
  let b2bPriceListValue = [];
  if (
    setting?.b2bPricingType === "PRICE_RULE" &&
    setting?.applyProductType === "SPECIFIC_PRODUCTS"
  ) {
    b2bPriceListValue = setting.applyProductValue;
  }

  if (setting?.b2bPricingType === "PRICE_LIST") {
    b2bPriceListValue = setting.b2bPricingSetting;
  }

  return {
    name: setting?.name
      ? setting?.name + (_action === "duplicate" ? " (Copy)" : "")
      : "",
    priority: setting?.priority.toString() ?? "",
    applyCustomerType: setting?.applyCustomerType ?? "ALL_CUSTOMERS",
    applyCustomerValue: setting?.applyCustomerValue ?? [],
    applyMarketsType: setting?.applyMarketsType ?? "ALL_MARKETS",
    applyMarketsValue: setting?.applyMarketsValue ?? [],
    b2bPricingType: setting?.b2bPricingType ?? "PRICE_RULE",
    b2bPriceRuleValue:
      setting?.b2bPricingType === "PRICE_RULE"
        ? setting?.b2bPricingSetting
        : {
            first: "DECREASE",
            second: "PERCENTAGE",
            third: "0",
          },
    b2bPriceListValue,
    applyProductType: setting?.applyProductType ?? "ALL_PRODUCTS",
    priceDisplayType: setting?.priceDisplayType ?? "SHOW_NEW_PRICE",
    applyToCollectionList:
      setting?.applyProductType === "SPECIFIC_COLLECTIONS"
        ? (setting?.applyProductValue ?? [])
        : [],
    startDate: setting?.startDate ?? startDate,
    endDate: setting?.endDate ?? null,
  };
};

export default function Index() {
  const navigate = useNavigate();
  const fetcher = useFetcher<any>();
  const loaderData = useLoaderData<any>();
  const [showReachBanner, setShowReachBanner] = useState(true);
  const [variantLimitError, setVariantLimitError] = useState<string | null>(null);
  const limitBannerRef = useRef<HTMLDivElement>(null);
  const variantLimitBannerRef = useRef<HTMLDivElement>(null);
  const todaysDate = useMemo(() => new Date(), []);

  const { setting, _action } = loaderData;
  const isSaving = fetcher.state !== "idle";

  const methods = useForm({
    defaultValues: initFormFactory(setting, _action, todaysDate),
  });

  const {
    handleSubmit,
    formState: { isDirty },
    reset,
    watch,
    setValue,
    setFocus,
    setError,
  } = methods;

  const watchB2BPriceRuleValue = watch("b2bPriceRuleValue");
  const watchB2BPriceListValue = watch("b2bPriceListValue");
  const watchB2BPricingType = watch("b2bPricingType");

  const handleDiscard = () => {
    if (!setting || _action === "duplicate") return navigate("/app/price/list");
    reset();
  };

  // Action after save
  useEffect(() => {
    if (fetcher) {
      if (fetcher.data?.success) {
        shopify.toast.show(fetcher.data?.message);
        // Show warning toast if near capacity
        if (fetcher.data?.warning) {
          setTimeout(() => {
            shopify.toast.show(fetcher.data.warning, { duration: 5000 });
          }, 500);
        }
        shopify.saveBar.hide(SAVE_BAR_ID);
        navigate(AFTER_SAVE_URL, {
          state: {
            showGuide: (fetcher.data as any)?.showGuide,
          },
        });
      } else {
        if (fetcher.data?.error === DUPLICATE_NAME_ERROR) {
          setError("name", {
            type: "manual",
            message: fetcher.data?.error,
          });
          setFocus("name");
        }
        if (fetcher.data?.error?.startsWith("PRIORITY_EXIST")) {
          setError("priority", {
            type: "manual",
            message: fetcher.data?.error.split("-").pop(),
          });
          setFocus("priority");
        }
        if (fetcher.data?.error === "LIMIT_SUBSCRIPTION_REACHED") {
          // Focus on the limit banner when subscription limit is reached
          setShowReachBanner(true);
          setTimeout(() => {
            limitBannerRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }, 100);
        }
        if (fetcher.data?.error === "VARIANT_LIMIT_EXCEEDED") {
          // Show banner for variant limit exceeded
          setVariantLimitError(fetcher.data?.message || "Variant limit exceeded");
          setTimeout(() => {
            variantLimitBannerRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }, 100);
        }
      }
    }
    // eslint-disable-next-line
  }, [fetcher]);

  // Recalculate new price when price rule changes (uses variant.price; hydrated on load for edit)
  useEffect(
    () => {
      const ruleThird = parseFloat(watchB2BPriceRuleValue.third);
      const ruleThirdValid =
        Number.isFinite(ruleThird) && ruleThird >= 0 && ruleThird <= 100;

      const newListProduct = watchB2BPriceListValue.map((product: any) => {
        return {
          ...product,
          variants: product.variants.map((variant: any) => {
            const originalPrice = variant.price ?? "0";
            const basePrice = parseFloat(originalPrice);
            const basePriceValid = Number.isFinite(basePrice) && basePrice >= 0;
            let newPrice = originalPrice;

            if (watchB2BPricingType === "PRICE_RULE") {
              if (!ruleThirdValid || !basePriceValid) {
                newPrice = basePriceValid ? originalPrice : "0";
              } else {
                const ruleFirst = watchB2BPriceRuleValue.first;
                const ruleSecond = watchB2BPriceRuleValue.second;

                if (ruleFirst === "DECREASE") {
                  if (ruleSecond === "PERCENTAGE") {
                    newPrice = (
                      basePrice -
                      (basePrice * ruleThird) / 100
                    ).toFixed(2);
                  } else {
                    newPrice = (basePrice - ruleThird).toFixed(2);
                  }
                } else {
                  if (ruleSecond === "PERCENTAGE") {
                    newPrice = (
                      basePrice +
                      (basePrice * ruleThird) / 100
                    ).toFixed(2);
                  } else {
                    newPrice = (basePrice + ruleThird).toFixed(2);
                  }
                }

                const parsed = parseFloat(newPrice);
                if (!Number.isFinite(parsed) || parsed < 0) {
                  newPrice = "0";
                }
              }
            } else {
              // Price list
              newPrice = variant.newPrice ?? originalPrice;
            }
            return {
              ...variant,
              newPrice: newPrice,
            };
          }),
        };
      });

      setValue("b2bPriceListValue", newListProduct as any);
    },
    // eslint-disable-next-line
    [
      watchB2BPriceRuleValue.first,
      watchB2BPriceRuleValue.second,
      watchB2BPriceRuleValue.third,
    ],
  );

  const renderSecondaryActionsStatus = () => {
    const { endDate, startDate, status } = setting;
    const currentDateObj = new Date();
    const endDateObj = new Date(endDate);

    if (!endDate && !startDate) {
      return status ? "Deactivate" : "Active";
    }

    if (!endDate || (endDate && currentDateObj < endDateObj)) {
      return "Deactivate";
    }

    return "Active";
  };

  const handleToggleStatus = () => {
    fetcher.submit(
      {
        data: {
          id: setting.id,
          status: renderSecondaryActionsStatus(),
          startDate: setting.startDate ?? setting.createdAt,
        },
        action: "update-status",
      },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  };
  // if (fetcher.data?.error === "LIMIT_SUBSCRIPTION_REACHED") {
  //   setReachBanner(true);
  // }
  return (
    <Page
      title="Set up B2B pricing"
      backAction={{
        content: "Management",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate(BACK_URL);
        },
      }}
      secondaryActions={
        setting && (
          <Button
            onClick={handleToggleStatus}
            loading={fetcher.state !== "idle" && fetcher.formMethod === "POST"}
          >
            {renderSecondaryActionsStatus()}
          </Button>
        )
      }
    >
      <SaveBar
        id={SAVE_BAR_ID}
        open={isDirty || !setting || _action === "duplicate"}
      >
        <button
          variant="primary"
          onClick={handleSubmit(
            (fieldValues) => {
              let applyProductValue = [];

              if (fieldValues.b2bPricingType === "PRICE_RULE") {
                applyProductValue = fieldValues.b2bPriceListValue;
              }

              if (
                fieldValues.applyProductType === "SPECIFIC_COLLECTIONS" &&
                fieldValues.b2bPricingType === "PRICE_RULE"
              ) {
                applyProductValue = fieldValues.applyToCollectionList;
              }

              const submitData: B2BPricingSetting = {
                id: loaderData?.setting?.id,
                name: fieldValues.name,
                priority: parseInt(fieldValues.priority),
                applyCustomerType: fieldValues.applyCustomerType as any,
                applyCustomerValue:
                  fieldValues.applyCustomerType === "CUSTOMER_TAGS"
                    ? fieldValues.applyCustomerValue
                    : [],
                applyMarketsType: fieldValues.applyMarketsType as any,
                applyMarketsValue:
                  fieldValues.applyMarketsType === "SPECIFIC_MARKETS"
                    ? fieldValues.applyMarketsValue
                    : [],
                b2bPricingType: fieldValues.b2bPricingType as any,
                b2bPricingSetting:
                  fieldValues.b2bPricingType === "PRICE_RULE"
                    ? fieldValues.b2bPriceRuleValue
                    : (fieldValues.b2bPriceListValue as any),
                applyProductType: fieldValues.applyProductType as any,
                applyProductValue,
                priceDisplayType: fieldValues.priceDisplayType as any,
                startDate: fieldValues.startDate,
                endDate: fieldValues.endDate,
              };

              fetcher.submit(
                { data: submitData, action: loaderData._action },
                {
                  method: "POST",
                  encType: "application/json",
                },
              );
            },
            (errors) => {
              const firstErrorField = Object.keys(errors)[0]; // Get the name of the first field with an error
              if (firstErrorField) {
                setFocus(firstErrorField as any);
              }
            },
          )}
          loading={isSaving ? "true" : undefined}
        ></button>
        <button onClick={handleDiscard} disabled={isSaving}></button>
      </SaveBar>

      <Box paddingBlockEnd="400">
        <Layout>
          {/* Variant Limit Error Banner */}
          {variantLimitError && (
            <Layout.Section>
              <div ref={variantLimitBannerRef}>
                <Banner
                  onDismiss={() => setVariantLimitError(null)}
                  icon={AlertTriangleIcon}
                  tone="critical"
                >
                  <Text as="p" variant="bodyMd">
                    {variantLimitError}
                  </Text>
                </Banner>
              </div>
            </Layout.Section>
          )}

          {showReachBanner &&
            fetcher.data?.error === "LIMIT_SUBSCRIPTION_REACHED" && (
              <Layout.Section>
                <div ref={limitBannerRef}>
                  <Banner
                    onDismiss={() => setShowReachBanner(false)}
                    icon={AlertTriangleIcon}
                    tone="warning"
                  >
                    <BlockStack gap="200">
                      <Text as="p" variant="bodyMd">
                        You have reached the maximum number of active/scheduled
                        B2B pricing on your plan (1/1)
                      </Text>

                      <InlineStack align="start">
                        <Button
                          variant="secondary"
                          onClick={() => navigate("/app/app-plan")}
                        >
                          Upgrade plan
                        </Button>
                      </InlineStack>
                    </BlockStack>
                  </Banner>
                </div>
              </Layout.Section>
            )}

          <Layout.Section>
            <BlockStack gap="400">
              <FormProvider {...methods}>
                <PriceRuleName />
                <ApplyCustomer />
                <Markets />
                <SetB2BPricing />
                <PriceDisplay />
                <DiscountProvider
                  locale="en-US"
                  ianaTimezone={loaderData.ianaTimezone}
                >
                  <ActiveDatesCard
                    startDate={{
                      value: watch("startDate", todaysDate.toISOString()),
                      onChange: (value) => {
                        setValue("startDate", value, {
                          shouldDirty: true,
                        });
                      },
                    }}
                    endDate={{
                      value: watch("endDate", null),
                      onChange: (value) => {
                        setValue("endDate", value ? value : null, {
                          shouldDirty: true,
                        });
                      },
                    }}
                    timezoneAbbreviation={loaderData.timezoneAbbreviation}
                  />
                </DiscountProvider>
              </FormProvider>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
