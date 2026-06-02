import { zodResolver } from "@hookform/resolvers/zod";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  useActionData,
  useFetcher,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Banner,
  BlockStack,
  Button,
  InlineGrid,
  Layout,
  List,
  Page,
  Tabs,
} from "@shopify/polaris";
import { useCallback, useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import {
  AdvancedSetting,
  AppliesCustomers,
  AppliesProducts,
  GeneralSettings,
  LimitOrderSettings,
} from "~/components/Order/OrderLimitForm";
import { Preview } from "~/components/Order/OrderLimitForm/Preview";
import {
  createOrderLimit,
  getGraphqlData,
  getOrderLimitById,
  updateOrderLimit,
  updateOrderLimitStatus,
} from "~/modules/order-limit/order-limit.server";
import {
  defaultOrderLimitValues,
  type OrderLimitFormData,
  orderLimitSchema,
} from "~/modules/order-limit/schemas/order-limit.schema";
import { authenticate } from "~/services/shopify.server";
import { SAVE_BAR_ID } from "~/utils/constants";

export const meta: MetaFunction = () => {
  return [{ title: "Set up order limit" }];
};

export async function loader({ params, request }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);
  const { id } = params;
  const queryParams = new URL(request.url).searchParams;
  const duplicate = queryParams.get("duplicate");
  const isDuplicate = duplicate === "true";

  const graphqlData = await getGraphqlData(admin.graphql);

  // Thông tin extension
  const extensionId = process.env.SHOPIFY_THEME_EXTENSION_ID; // từ shopify.app.toml
  const blockType = "order-limit"; // handle trong app block
  const appBlockOrderLimitDeepLink = `https://${session.shop}/admin/themes/${graphqlData?.themes?.edges[0]?.node.id.split("/").pop()}/editor?template=product&addAppBlockId=${extensionId}/${blockType}&target=mainSection`;

  // If id is 'new', return default values
  if (id === "new") {
    return {
      orderLimit: defaultOrderLimitValues,
      isNew: true,
      graphqlData,
    };
  } else {
    const orderLimit = await getOrderLimitById(+id!, session.shop);

    if (isDuplicate && orderLimit) {
      orderLimit.name = `${orderLimit.name} (Copy)`;
    }

    return {
      orderLimit: orderLimit,
      isEditing: true,
      graphqlData,
      isDuplicate,
      appBlockOrderLimitDeepLink,
      isAddedOrderLimitAppBlock:
        graphqlData?.themes?.edges[0]?.node?.files?.nodes[0]?.body?.content.includes(
          `blocks/order-limit/${extensionId}`,
        ),
    };
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  const { session, admin } = await authenticate.admin(request);
  const { id } = params;
  const formData = await request.formData();
  console.log("🚀 ~ action ~ formData:", formData);
  const data = JSON.parse(formData.get("data") as string);
  const action = formData.get("action");

  switch (action) {
    case "create": {
      try {
        const orderLimit = await createOrderLimit(
          data,
          session.shop,
          admin.graphql,
        );
        return { success: true, orderLimit: orderLimit, action };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
            action,
          },
          { status: 400 },
        );
      }
    }
    case "update": {
      try {
        const orderLimit = await updateOrderLimit(
          data,
          session.shop,
          +id!,
          admin.graphql,
        );
        return { success: true, orderLimit: orderLimit, action };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
            action,
          },
          { status: 400 },
        );
      }
    }
    case "duplicate": {
      try {
        const orderLimit = await createOrderLimit(
          data,
          session.shop,
          admin.graphql,
        );
        return { success: true, orderLimit: orderLimit, action: "create" };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
            action,
          },
          { status: 400 },
        );
      }
    }
    case "update-status": {
      try {
        const status = formData.get("status") as string;

        const orderLimit = await updateOrderLimitStatus(
          status === "activate",
          session.shop,
          +id!,
          admin.graphql,
        );

        return {
          success: true,
          orderLimit: orderLimit,
          action: "update-status",
        };
      } catch (error) {
        return json(
          {
            success: false,
            error:
              error instanceof Error ? error.message : JSON.stringify(error),
          },
          { status: 400 },
        );
      }
    }
    case "check-app-block": {
      const graphqlData = await getGraphqlData(admin.graphql);
      const extensionId = process.env.SHOPIFY_THEME_EXTENSION_ID;
      const isAddedOrderLimitAppBlock =
        graphqlData?.themes?.edges[0]?.node?.files?.nodes[0]?.body?.content.includes(
          `blocks/order-limit/${extensionId}`,
        );

      return {
        success: true,
        isAddedOrderLimitAppBlock,
      };
    }

    default:
      return json({ success: false, error: "Invalid action" }, { status: 400 });
  }
}

export default function OrderLimit() {
  const loaderData = useLoaderData<any>();
  const actionData = useActionData<any>();
  const navigate = useNavigate();
  const submit = useSubmit();
  const navigation = useNavigation();
  const fetcher = useFetcher<any>();

  const isSubmitting = navigation.state === "submitting";

  const [selectedTab, setSelectedTab] = useState(0);

  const methods = useForm<OrderLimitFormData>({
    resolver: zodResolver(orderLimitSchema),
    defaultValues: loaderData.orderLimit,
  });

  const {
    handleSubmit,
    formState: { isDirty },
    reset,
    setError,
    watch,
  } = methods;

  const onSubmit = (data: OrderLimitFormData) => {
    console.log("🚀 ~ onSubmit ~ data:", data);
    const { previewProduct, ...submitData } = data;

    const formData = new FormData();
    formData.append(
      "action",
      loaderData.isDuplicate
        ? "duplicate"
        : loaderData.isEditing
          ? "update"
          : "create",
    );
    formData.append("id", loaderData.orderLimit?.id?.toString() || "");
    formData.append("data", JSON.stringify(submitData));
    submit(formData, { method: "post" });
  };

  const onError = (errors: any) => {
    console.log("🚀 ~ onError ~ errors:", errors);
    const firstError = Object.keys(errors)[0] as keyof OrderLimitFormData;
    console.log("🚀 ~ onError ~ firstError:", firstError);

    const errorInTabAdvancedSetting = ["warningMessage"];

    if (errorInTabAdvancedSetting.includes(firstError)) {
      setSelectedTab(1);
    } else {
      setSelectedTab(0);
    }

    const targetRef = document.querySelector(
      `[data-ol-field="${firstError}"]`,
    ) as HTMLElement | null;
    if (targetRef && typeof targetRef.scrollIntoView === "function") {
      targetRef.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleDiscard = () => {
    if (loaderData.isDuplicate) {
      navigate("/app/order/order-limit/list");
    } else {
      reset();
    }
  };

  const tabs = [
    {
      id: "order-limit-settings",
      content: "Order Limit settings",
      panelID: "order-limit-settings-panel",
    },
    {
      id: "advanced-settings",
      content: "Advanced settings",
      panelID: "advanced-settings-panel",
    },
  ];

  const handleTabChange = useCallback(
    (selectedTabIndex: number) => setSelectedTab(selectedTabIndex),
    [],
  );

  async function handleToggleStatus(status: string) {
    await shopify.saveBar.hide(SAVE_BAR_ID);
    reset();
    const formData = new FormData();
    formData.append("action", "update-status");
    formData.append("id", loaderData.orderLimit?.id?.toString() || "");
    formData.append("status", status);
    submit(formData, { method: "post" });
  }

  // Auto check app block when user returns to the page after adding app block
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !loaderData.isNew) {
        const formData = new FormData();
        formData.append("action", "check-app-block");
        fetcher.submit(formData, { method: "post" });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loaderData.isNew, fetcher]);

  useEffect(() => {
    if (actionData) {
      if (actionData.success) {
        if (actionData.action === "create") {
          navigate(`/app/order/order-limit/${actionData.orderLimit.id}`);
          reset(actionData.orderLimit);
        }
        if (actionData.action === "update") {
          reset(actionData.orderLimit);
        }
        shopify.toast.show("Settings saved");
      } else {
        if (actionData.error === "Name already exists") {
          setError("name", {
            message: actionData.error,
          });
        }
        if (actionData.error === "Priority already exists") {
          setError("priority", {
            message: actionData.error,
          });
        }
      }
    }
  }, [actionData]);

  return (
    <FormProvider {...methods}>
      <SaveBar id={SAVE_BAR_ID} open={isDirty || loaderData.isDuplicate}>
        <button
          variant="primary"
          onClick={handleSubmit(onSubmit, onError)}
          disabled={isSubmitting}
          loading={isSubmitting ? "true" : undefined}
        >
          Save
        </button>
        <button
          onClick={handleDiscard}
          disabled={isSubmitting}
          loading={isSubmitting ? "true" : undefined}
        >
          Discard
        </button>
      </SaveBar>
      <Page
        title="Set up order limit"
        backAction={{
          content: "Order",
          onAction: () => navigate("/app/order/order-limit/list"),
        }}
        secondaryActions={
          !loaderData.isNew &&
          !loaderData.isDuplicate &&
          (loaderData.orderLimit.isActive ? (
            <Button
              onClick={() => handleToggleStatus("deactivate")}
              loading={isSubmitting}
            >
              Deactivate
            </Button>
          ) : (
            <Button
              onClick={() => handleToggleStatus("activate")}
              loading={isSubmitting}
            >
              Activate
            </Button>
          ))
        }
      >
        {!fetcher.data?.isAddedOrderLimitAppBlock &&
          !loaderData.isAddedOrderLimitAppBlock &&
          !loaderData.isNew && (
            <Banner
              title="Add Order Limit Message block to Your Store"
              action={{
                content: "Add app block",
                onAction: () =>
                  window.open(loaderData.appBlockOrderLimitDeepLink, "_blank"),
              }}
              tone="warning"
            >
              <List>
                <List.Item>
                  To display the Order Limit Message block to your customers,
                  you need to add our app block to your theme.
                </List.Item>
              </List>
            </Banner>
          )}

        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              <Tabs
                tabs={tabs}
                selected={selectedTab}
                onSelect={handleTabChange}
              >
                <div className="mt-4 mb-4">
                  <InlineGrid
                    columns={{
                      xs: 1,
                      lg: "512px 410px",
                    }}
                    gap="400"
                    alignItems="start"
                  >
                    {selectedTab === 0 && (
                      <BlockStack gap="400">
                        <GeneralSettings />
                        <LimitOrderSettings />
                        <AppliesCustomers />
                        {watch("limitLevel") === "PER_PRODUCT" && (
                          <AppliesProducts />
                        )}
                      </BlockStack>
                    )}
                    {selectedTab === 1 && (
                      <BlockStack gap="400">
                        <AdvancedSetting />
                      </BlockStack>
                    )}

                    <div className="lg:sticky lg:top-4">
                      <Preview />
                    </div>
                  </InlineGrid>
                </div>
              </Tabs>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Page>
    </FormProvider>
  );
}
