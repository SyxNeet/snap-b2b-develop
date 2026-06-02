import { zodResolver } from "@hookform/resolvers/zod";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import type { TabProps } from "@shopify/polaris";
import {
  Banner,
  BlockStack,
  Button,
  InlineStack,
  Page,
  Tabs,
  Text,
} from "@shopify/polaris";
import { AlertTriangleIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import {
  DiscountSettings,
  GeneralSettings,
  PreviewSection,
  TableSetting,
} from "~/components/QuantityBreak";
import { QuantityBreakFormSchema } from "~/domains/quantity-break/types";
import { getQuantityBreakFormValue } from "~/modules/quantity-break/utils";
import {
  getActiveScheduleB2BPricingSettings,
  updateB2BPricingConfigurations,
} from "~/services/b2b-pricing.server";
import prisma from "~/services/db.server";
import { getActiveSubscription } from "~/services/pricing-plan.server";
import {
  createQuantityBreakSetting,
  getGraphqlData,
  getQuantityBreakSetting,
  isAddedQuantityBreakAppBlock,
  updateQuantityBreakSetting,
  updateQuantityBreakSettingStatus,
} from "~/services/quantity-break.server";
import { authenticate } from "~/services/shopify.server";
import { SAVE_BAR_ID } from "~/utils/constants";
import { isWithinRange } from "~/utils/helper";

export const meta: MetaFunction = () => {
  return [{ title: "Set up Quantity Break" }];
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { admin, session, redirect } = await authenticate.admin(request);
  const queryParams = new URL(request.url).searchParams;
  const isDuplicate = queryParams.get("duplicate") === "true";

  const id = params.id;
  if (!id) {
    redirect("/app/price/setting/quantity-break/new");
  }

  const graphqlData = await getGraphqlData(admin.graphql);

  // Thông tin extension
  const extensionId = process.env.SHOPIFY_THEME_EXTENSION_ID; // từ shopify.app.toml
  const blockType = "quantity-breaks"; // handle trong app block
  const appBlockQuantityBreakDeepLink = `https://${session.shop}/admin/themes/current/editor?template=product&addAppBlockId=${extensionId}/${blockType}&target=mainSection`;

  let quantityBreakSetting = null;
  if ((id && id !== "new") || (id && isDuplicate)) {
    quantityBreakSetting = await getQuantityBreakSetting(id, session.shop);
  }

  return {
    graphqlData,
    isNew: id === "new",
    quantityBreakSetting,
    isDuplicate,
    appBlockQuantityBreakDeepLink,
    isAddedQuantityBreakAppBlock: isAddedQuantityBreakAppBlock(
      graphqlData?.themes?.edges[0]?.node?.files?.nodes[0]?.body?.content,
    ),
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");
  const data = formData.get("data");

  const activeSubscription = await getActiveSubscription(admin.graphql);
  if (
    activeSubscription.currentAppInstallation.activeSubscriptions.length === 0
  ) {
    // Allow user update status to deactivate
    if (
      !(action === "update-status" && formData.get("status") === "deactivate")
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
            action === "update" ? Number(formData.get("id")) : undefined,
          )
        ).length;

        if (totalActiveScheduledCount >= 1) {
          return json(
            {
              success: false,
              error: "LIMIT_SUBSCRIPTION_REACHED",
            },
            { status: 400 },
          );
        }
      }
    }
  }

  switch (action) {
    case "create": {
      try {
        const response = await createQuantityBreakSetting(
          JSON.parse(data as string),
          session.shop,
        );

        // Create automatic discount app if not exist and save b2b setting to metafields
        await updateB2BPricingConfigurations(session.shop, admin.graphql);

        return json({
          success: true,
          data: response,
          message: "Create quantity break setting successfully",
        });
      } catch (error) {
        return json(
          {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          },
          { status: 400 },
        );
      }
    }
    case "update": {
      try {
        const response = await updateQuantityBreakSetting(
          Number(formData.get("id")),
          JSON.parse(data as string),
          session.shop,
        );

        // Create automatic discount app if not exist and save b2b setting to metafields
        await updateB2BPricingConfigurations(session.shop, admin.graphql);
        return json({
          success: true,
          data: response,
          message: "Update quantity break setting successfully",
        });
      } catch (error) {
        return json(
          {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          },
          { status: 400 },
        );
      }
    }
    case "update-status": {
      try {
        const response = await updateQuantityBreakSettingStatus(
          Number(formData.get("id")),
          session.shop,
          formData.get("status") as string,
        );

        await updateB2BPricingConfigurations(session.shop, admin.graphql);

        return json({
          success: true,
          data: response,
          message: "Update quantity break setting status successfully",
        });
      } catch (error) {
        return json(
          {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
          },
          { status: 400 },
        );
      }
    }
    default:
      return json({ success: false, error: "Invalid action" }, { status: 400 });
  }
}

export default function QuantityBreakSetup() {
  const loaderData = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const submit = useSubmit();
  const actionData = useActionData<any>();
  const isLoading = navigation.state === "submitting";
  const navigate = useNavigate();

  const [selectedTab, setSelectedTab] = useState(0);
  const [showReachBanner, setShowReachBanner] = useState(true);

  // Initialize React Hook Form
  const methods = useForm({
    resolver: zodResolver(QuantityBreakFormSchema),
    defaultValues: getQuantityBreakFormValue(
      loaderData.quantityBreakSetting,
      loaderData.isDuplicate,
    ) as any,
    mode: "onSubmit",
  });
  const {
    handleSubmit,
    reset,
    formState: { errors, isDirty },
    setError,
  } = methods;

  // Children use form context for arrays and watchers

  const tabs: TabProps[] = [
    {
      id: "general-settings",
      content: "General settings",
      accessibilityLabel: "General settings",
      panelID: "general-settings-content",
    },
    {
      id: "discount-settings",
      content: "Discount settings",
      panelID: "discount-settings-content",
    },
    {
      id: "table-settings",
      content: "Table settings",
      panelID: "table-settings-content",
    },
  ];

  const handleTabChange = (selectedTabIndex: number) => {
    setSelectedTab(selectedTabIndex);
  };

  // SaveBar handlers
  const handleSave = () => {
    handleSubmit((data) => {
      const formData = new FormData();
      formData.append(
        "action",
        loaderData.isNew || loaderData.isDuplicate ? "create" : "update",
      );
      formData.append(
        "id",
        loaderData.quantityBreakSetting?.id.toString() || "",
      );
      formData.append("data", JSON.stringify(data));
      submit(formData, {
        method: "POST",
      });
    })();
  };

  const handleDiscard = () => {
    if (loaderData.isDuplicate) {
      navigate(`/app/price/list`);
    } else {
      reset();
    }
  };

  function handleUpdateStatus(status: string) {
    const formData = new FormData();
    formData.append("action", "update-status");
    formData.append(
      "id",
      loaderData.quantityBreakSetting?.id.toString() as string,
    );
    formData.append("status", status);
    submit(formData, { method: "POST" });
  }

  useEffect(() => {
    async function handleAfterSave() {
      if (actionData) {
        if (actionData.success) {
          shopify.toast.show("Save successfully");
          await shopify.saveBar.hide(SAVE_BAR_ID);
          navigate(`/app/price/setting/quantity-break/${actionData.data.id}`);
          reset(getQuantityBreakFormValue(actionData.data));
        } else {
          if (actionData.error === "LIMIT_SUBSCRIPTION_REACHED") {
            setShowReachBanner(true);
          }
          setSelectedTab(0);
          switch (actionData.error) {
            case "Priority already exists":
              setError("priority", {
                type: "manual",
                message: actionData.error,
              });
              break;
            case "Name already exists":
              setError("discountName", {
                type: "manual",
                message: "There is a discount with this name already",
              });
              break;

            default:
              break;
          }
        }
      }
    }

    handleAfterSave();
  }, [actionData]);

  useEffect(() => {
    const errorKeyInTabGeneralSetting = ["discountName", "priority"];
    const errorKeyInTabDiscountSetting = [
      "discountRanges",
      "specificCustomers",
      "specificProducts",
      "specificCollections",
      "customerSegments",
      "customerTags",
      "excludeCustomerOption",
      "excludeCustomersValue",
      "excludeCustomerTagsValue",
    ];

    const errorKeyInTabTableSetting = [
      "tableStyle",
      "showAddToCart",
      "headerBackgroundColor",
      "headerTextColor",
      "headerTextAlign",
      "headerTextSize",
      "tableBackgroundColor",
      "tableTextColor",
      "tableHoverBackgroundColor",
      "tableHoverTextColor",
      "borderRadius",
      "borderWidth",
      "borderColor",
      "borderStyle",
    ];

    const errorKeys = Object.keys(errors);

    if (errorKeys.length === 0) {
      return;
    }

    const firstErrorKey = errorKeys[0];

    if (errorKeyInTabGeneralSetting.includes(firstErrorKey)) {
      setSelectedTab(0);
    } else if (errorKeyInTabDiscountSetting.includes(firstErrorKey)) {
      setSelectedTab(1);
    } else if (errorKeyInTabTableSetting.includes(firstErrorKey)) {
      setSelectedTab(2);
    }

    setTimeout(() => {
      const el = document.querySelector(
        `[data-qb-field="${firstErrorKey}"]`,
      ) as HTMLElement | null;
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 0);
  }, [errors]);

  return (
    <FormProvider {...methods}>
      <Page
        title="Set up Quantity Break"
        backAction={{ url: "/app/price/list" }}
        secondaryActions={
          !loaderData.isNew &&
          !loaderData.isDuplicate &&
          (isWithinRange(
            loaderData.quantityBreakSetting?.startDate as string,
            loaderData.quantityBreakSetting?.endDate,
          ) ? (
            <Button
              onClick={() => handleUpdateStatus("deactivate")}
              loading={isLoading}
            >
              Deactivate
            </Button>
          ) : (
            <Button
              onClick={() => handleUpdateStatus("activate")}
              loading={isLoading}
            >
              Activate
            </Button>
          ))
        }
      >
        {showReachBanner &&
          actionData?.error === "LIMIT_SUBSCRIPTION_REACHED" && (
            <Banner
              onDismiss={() => setShowReachBanner(false)}
              icon={AlertTriangleIcon}
              tone="warning"
            >
              <BlockStack gap="200">
                <Text as="p" variant="bodyMd">
                  You have reached the maximum number of active/scheduled B2B
                  pricing on your plan (1/1)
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
          )}
        {!loaderData.isAddedQuantityBreakAppBlock && !loaderData.isNew && (
          <Banner
            title="Add Quantity Break table to your store"
            tone="warning"
            action={{
              content: "Add quantity break table",
              onAction() {
                window.open(loaderData.appBlockQuantityBreakDeepLink, "_blank");
              },
            }}
            onDismiss={() => {}}
          >
            <p>
              To display the quantity break table to your customers, you need to
              add our app block to your theme
            </p>
          </Banner>
        )}
        <Tabs
          tabs={tabs}
          selected={selectedTab}
          onSelect={handleTabChange}
        ></Tabs>
        <div className="flex gap-4">
          <div className="w-[60%]">
            {selectedTab === 0 && (
              <GeneralSettings graphqlData={loaderData.graphqlData} />
            )}
            {selectedTab === 1 && <DiscountSettings />}
            {selectedTab === 2 && <TableSetting />}
          </div>
          <div className="w-[40%]">
            <div className="sticky top-0">
              <PreviewSection />
            </div>
          </div>
        </div>
      </Page>

      <SaveBar id={SAVE_BAR_ID} open={isDirty || loaderData.isDuplicate}>
        <button
          variant="primary"
          onClick={handleSave}
          disabled={isLoading}
          loading={isLoading ? "true" : undefined}
        >
          Save
        </button>
        <button
          onClick={handleDiscard}
          disabled={isLoading}
          loading={isLoading ? "true" : undefined}
        >
          Discard
        </button>
      </SaveBar>
    </FormProvider>
  );
}
