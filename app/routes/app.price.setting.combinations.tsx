import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import {
  json,
  useActionData,
  useLoaderData,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Banner,
  BlockStack,
  Card,
  Checkbox,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { useField, useForm } from "@shopify/react-form";
import { useEffect } from "react";
import {
  createDiscountAutomaticApp,
  getB2BPricingSettings,
  getDiscountCombinations,
  getMerchantAutomaticDiscountAppId,
  updateDiscountAutomaticApp,
  updateMerchantAutomaticDiscountAppId,
} from "~/services/b2b-pricing.server";
import { authenticate } from "~/services/shopify.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  const automaticDiscountAppId = await getMerchantAutomaticDiscountAppId(
    session.shop,
  );

  if (!automaticDiscountAppId) {
    return {
      productDiscounts: false,
      orderDiscounts: false,
      shippingDiscounts: false,
    };
  }

  const combinations = await getDiscountCombinations(
    admin.graphql,
    automaticDiscountAppId,
  );

  return combinations;
}

export async function action({ request }: ActionFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");
  const data = JSON.parse(formData.get("data") as string);

  switch (action) {
    case "save": {
      let automaticDiscountAppId = await getMerchantAutomaticDiscountAppId(
        session.shop,
      );
      if (!automaticDiscountAppId) {
        const b2bPriceSettings = await getB2BPricingSettings(
          session.shop,
          true,
        );
        automaticDiscountAppId = await createDiscountAutomaticApp(
          admin.graphql,
          b2bPriceSettings,
        );
        await updateMerchantAutomaticDiscountAppId(
          session.shop,
          automaticDiscountAppId,
        );
      }

      const input = {
        combinesWith: data,
      };

      const discountId = await updateDiscountAutomaticApp(
        admin.graphql,
        automaticDiscountAppId,
        input,
      );
      if (discountId?.status === "error") {
        return { status: "error", error: discountId?.error };
      }
      return { status: "success" };
    }
    default:
      return json(
        { status: "fail", errors: [{ message: "Invalid action" }] },
        { status: 400 },
      );
  }
}
export const meta: MetaFunction = () => {
  return [{ title: "Combinations" }];
};
export default function Index() {
  const submitServer = useSubmit();
  const navigation = useNavigation();
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  useEffect(() => {
    if (actionData?.status === "error") {
      shopify.toast.show(
        (actionData as any)?.error || "Error saving combinations",
      );
    }
  }, [actionData]);
  const isSubmitting = navigation.state !== "idle";
  const { fields, dirty, submit, reset } = useForm({
    fields: {
      productDiscounts: useField(loaderData.productDiscounts),
      orderDiscounts: useField(loaderData.orderDiscounts),
      shippingDiscounts: useField(loaderData.shippingDiscounts),
    },
    onSubmit: async (fieldValues) => {
      const formData = new FormData();
      formData.append("action", "save");
      formData.append("data", JSON.stringify(fieldValues));
      submitServer(formData, {
        method: "POST",
      });

      return { status: "success" };
    },
  });

  function handleSubmit() {
    submit();
  }

  function handleDiscard() {
    reset();
  }

  return (
    <Page
      title="Set Combinations"
      backAction={{
        url: "/app/price/list",
      }}
    >
      <SaveBar id="save-bar" open={dirty}>
        <button
          variant="primary"
          onClick={handleSubmit}
          loading={isSubmitting ? "true" : undefined}
        ></button>
        <button onClick={handleDiscard} disabled={isSubmitting}></button>
      </SaveBar>
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <BlockStack>
                <Text as="h3" variant="headingSm" fontWeight="medium">
                  B2B pricing combinations
                </Text>
                <Text as="p" variant="bodyMd">
                  Your B2B pricing will be combined with:
                </Text>
              </BlockStack>
              <Banner>
                <p>
                  With discounts are not combinable, only the best discount will
                  be applied.
                </p>
              </Banner>
              <BlockStack gap="100">
                <Checkbox
                  label="Product discount"
                  checked={fields.productDiscounts.value}
                  onChange={(newChecked) => {
                    fields.productDiscounts.onChange(newChecked);
                  }}
                />
                <Checkbox
                  label="Order discount"
                  checked={fields.orderDiscounts.value}
                  onChange={(newChecked) => {
                    fields.orderDiscounts.onChange(newChecked);
                  }}
                />
                <Checkbox
                  label="Shipping discount"
                  checked={fields.shippingDiscounts.value}
                  onChange={(newChecked) => {
                    fields.shippingDiscounts.onChange(newChecked);
                  }}
                />
              </BlockStack>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
