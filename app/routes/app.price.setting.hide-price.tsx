import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  TypedResponse,
} from "@remix-run/node";
import { json, useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import { BlockStack, Box, Page } from "@shopify/polaris";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { HidePriceApplyProduct } from "~/components/HidePrice/ApplyProducts/HidePriceApplyProduct";
import { HidePriceWithCustomers } from "~/components/HidePrice/HidePriceWithCustomers/HidePriceWithCustomers";
import { LogicHidePrice } from "~/components/HidePrice/LogicHidePrice";
import { ShowRegistrationFormButton } from "~/components/HidePrice/ShowRegistrationFormButton";
import {
  getDefaultHidePriceSetting,
  type HidePriceSetting,
} from "~/interfaces/hide-price";
import prisma from "~/services/db.server";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  const [registrationFormList, settingHidePrice] = await Promise.all([
    prisma.registrationForm.findMany({
      where: {
        shop: session.shop,
      },
    }),
    prisma.settingHidePrice.findFirst({
      where: {
        shop: session.shop,
      },
    }),
  ]);

  return { registrationFormList, settingHidePrice };
}

export async function action({ request }: ActionFunctionArgs): Promise<
  TypedResponse<{
    success: boolean;
    message?: string;
    data: any;
  }>
> {
  try {
    const { session, admin } = await authenticate.admin(request);

    const formData = await request.formData();
    const action = formData.get("action") as "upsert";
    const requestData = formData.get("data") as string;

    switch (action) {
      case "upsert":
        const response = await prisma.settingHidePrice.upsert({
          where: {
            shop: session.shop,
          },
          create: {
            shop: session.shop,
            setting: JSON.parse(requestData),
          },
          update: {
            setting: JSON.parse(requestData),
          },
        });

        await upsertAppMetafields({
          graphql: admin.graphql,
          key: "setting-hide-price",
          value: JSON.stringify(response.setting),
          type: "json",
        });

        return json(
          {
            success: true,
            data: response,
            message: "Setting updated successfully",
          },
          { status: 200 },
        );

      default:
        throw new Error("Invalid action");
    }
  } catch (error) {
    return json(
      {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : "Unknown error",
      },
      {
        status: 500,
      },
    );
  }
}

export const meta: MetaFunction = () => {
  return [{ title: "Hide-price" }];
};

export default function HidePrice() {
  const navigate = useNavigate();
  const { registrationFormList, settingHidePrice } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  const methods = useForm<HidePriceSetting>({
    defaultValues: settingHidePrice?.setting
      ? getDefaultHidePriceSetting(settingHidePrice?.setting)
      : {
          logic: "do_not_hide_price",
          hidePriceOnProduct: {
            type: "all_products",
            value: [],
          },
          hidePriceOnCustomer: {
            type: "all_customers",
            value: [],
            isExcludeCustomer: false,
            excludeCustomerOption: "customer-tags",
            excludeCustomersValue: [],
          },
          isShowRegistrationFormButton: {
            value: "no",
            registrationForm: {
              handle: "",
            },
          },
          replacePriceWith: "<p><br></p>",
        },
  });

  const { reset } = methods;

  const onSubmit = (data: HidePriceSetting) => {
    const formData = new FormData();
    formData.append("action", "upsert");
    formData.append("data", JSON.stringify(data));

    fetcher.submit(formData, {
      method: "post",
    });
  };

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data?.success) {
        reset(fetcher.data?.data?.setting); // Optional: Use updated values from response
        shopify.toast.show("Setting saved");
      } else {
        shopify.toast.show("Failed to save", { isError: true });
      }
    }
  }, [fetcher.data, reset]);

  return (
    <Page
      title="Hide price"
      backAction={{
        content: "Management",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/price/manage");
        },
      }}
    >
      <Box paddingBlockEnd="400">
        <BlockStack gap="400">
          <SaveBar id="my-save-bar" open={methods.formState.isDirty}>
            <button
              variant="primary"
              onClick={methods.handleSubmit(onSubmit)}
              loading={
                fetcher.state !== "idle" &&
                fetcher.formData?.get("action") === "upsert"
                  ? "true"
                  : undefined
              }
            ></button>
            <button
              onClick={() => {
                methods.reset();
              }}
            ></button>
          </SaveBar>

          <FormProvider {...methods}>
            <LogicHidePrice />
            <HidePriceApplyProduct />
            <HidePriceWithCustomers />
            <ShowRegistrationFormButton
              registrationFormOptions={registrationFormList.map((item) => ({
                value: item.handle || "",
                label: item.formName || "",
              }))}
            />
          </FormProvider>
        </BlockStack>
      </Box>
    </Page>
  );
}
