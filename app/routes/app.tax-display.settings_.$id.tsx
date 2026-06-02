import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Badge,
  BlockStack,
  Box,
  Button,
  Grid,
  Layout,
  Page,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import PreviewTaxDisplay from "~/components/TaxDisplay/SetupTax/PreviewDisplayTax";
import SettingTaxDisplayRule from "~/components/TaxDisplay/SetupTax/SettingTaxDisplayRule";
import type { TaxFormData } from "~/interfaces/taxDisplay";
import { authenticate } from "~/services/shopify.server";
import {
  activeTaxDisplaySetting,
  creatTaxDisplaySetting,
  getTaxDisplaySettingById,
  updateTaxDisplaySetting,
  upsertTaxdisplayMetafield,
} from "~/services/taxDisplay.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const { id } = params;
  const url = new URL(request.url);
  const duplicate = url.searchParams.get("duplicate");
  let taxForm = {};
  async function getGraphqlData() {
    const response = await admin.graphql(`{
      shop {
        currencyFormats {
          moneyFormat
        }
      }
    }`);

    const data = await response.json();

    return data.data;
  }

  if (id == "new") {
    taxForm = {
      name: "",
      priority: "",
      applyCustomers: {
        type: ["all_customers"],
        tagValue: [],
        customerValue: [],
      },
      applyProducts: {
        type: ["all_products"],
        productSpecific: [],
        collectionSpecific: [],
      },
      taxDisplay: {
        taxType: "VAT",
        type: "both_prices",
        exclColor: "#303030",
        incColor: "#EA916E",
        exclFontSize: 14,
        incFrontSize: 14,
      },
      applyFor: ["index", "collection", "product", "search", "quick_order_form"],
      includeTaxInPrice: false,
    };
  } else {
    const taxDisplaySetting = await getTaxDisplaySettingById(
      session.shop,
      Number(id),
    );
    if (taxDisplaySetting) {
      taxForm = taxDisplaySetting;
    }
  }
  if (taxForm && !taxForm.taxDisplay.taxType) {
    taxForm.taxDisplay.taxType = "VAT";
  }
  // Fetch shop graphql data (moneyFormat) and include it in the response
  const graphqlData = await getGraphqlData();
  return json({
    taxForm: taxForm as TaxFormData,
    id,
    action: duplicate ? "duplicate" : "update",
    graphqlData,
  });
};
export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const { id } = params;
  const formData = await request.formData();
  const actionType = formData.get("action");
  switch (actionType) {
    case "save": {
      const data = formData.get("data");
      if (id == "new") {
        const parsedData: TaxFormData = JSON.parse(data as string);
        const result = await creatTaxDisplaySetting(session.shop, parsedData);
        if (!result?.success) {
          return json({ success: false, error: result?.error });
        }
      } else {
        const parsedData: TaxFormData = JSON.parse(data as string);
        const result = await updateTaxDisplaySetting(
          session.shop,
          Number(id),
          parsedData,
        );
        if (!result?.success) {
          return json({ success: false, error: result?.error });
        }
      }
      break;
    }
    case "active": {
      await activeTaxDisplaySetting(session.shop, Number(id));
      break;
    }
    case "duplicate": {
      const data = formData.get("data");
      const parsedData: TaxFormData = JSON.parse(data as string);
      const result = await creatTaxDisplaySetting(session.shop, parsedData);
      if (!result?.success) {
        return json({ success: false, error: result?.error });
      }
      break;
    }
  }
  await upsertTaxdisplayMetafield(session.shop, admin.graphql);
  return json({ success: true });
};
export default function SetUpTax() {
  const { taxForm, id, action } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigate = useNavigate();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSaving = navigation.state === "submitting";
  const [checkDirty, setCheckDirty] = useState(
    action === "duplicate" ? true : false,
  );
  const methods = useForm({
    defaultValues:
      action === "duplicate"
        ? {
            ...taxForm,
            name: `${taxForm.name} (Copy)`,
          }
        : (taxForm as TaxFormData),
  });
  const {
    handleSubmit,
    formState: { isDirty },
    setError,
    reset,
    watch,
  } = methods;
  useEffect(() => {
    if (actionData) {
      if ((actionData as any).success) {
        shopify.toast.show("Tax setting saved successfully");
        setCheckDirty(false);
        reset();
        navigate("/app/tax-display/settings", { replace: true });
      } else {
        if (
          (actionData as any).error ===
          "There is tax display setting with this name already"
        ) {
          setError("name", {
            type: "manual",
            message: (actionData as any).error,
          });
        }
        if ((actionData as any).error?.startsWith("PRIORITY_EXIST")) {
          setError("priority", {
            type: "manual",
            message: (actionData as any).error.split("-").pop(),
          });
        }
      }
    }
  }, [actionData, setError, navigate]);

  const onSubmit = (data: TaxFormData) => {
    let isValid = true;

    if (
      watch("applyCustomers.type")[0] === "specific_customers" &&
      (!watch("applyCustomers.customerValue") ||
        watch("applyCustomers.customerValue").length === 0)
    ) {
      setError("applyCustomers.customerValue" as any, {
        type: "required",
        message: "Please select at least one customer",
      });
      isValid = false;
    }

    if (
      watch("applyProducts.type")[0] === "specific_products" &&
      (!watch("applyProducts.productSpecific") ||
        watch("applyProducts.productSpecific").length === 0)
    ) {
      setError("applyProducts.productSpecific" as any, {
        type: "required",
        message: "Please select at least one product",
      });
      isValid = false;
    }

    if (
      watch("applyProducts.type")[0] === "specific_collections" &&
      (!watch("applyProducts.collectionSpecific") ||
        watch("applyProducts.collectionSpecific").length === 0)
    ) {
      setError("applyProducts.collectionSpecific" as any, {
        type: "required",
        message: "Please select at least one collection",
      });
      isValid = false;
    }
    if (!isValid) {
      return;
    }
    const formData = new FormData();
    if (action === "duplicate") {
      formData.append("action", "duplicate");
    } else {
      formData.append("action", "save");
    }
    formData.append("data", JSON.stringify(data));
    submit(formData, {
      method: "POST",
    });
  };
  const handleDiscard = () => {
    if (id === "new" || action === "duplicate") {
      setCheckDirty(false);
      reset();
      return navigate("/app/tax-display/settings");
    }
    reset();
  };
  const handleActive = () => {
    const formData = new FormData();
    formData.append("action", "active");
    submit(formData, {
      method: "POST",
    });
  };

  let badge = null;
  if (id !== "new" && action !== "duplicate") {
    if (taxForm.status) {
      badge = <Badge tone="success">Active</Badge>;
    } else {
      badge = <Badge>Expired</Badge>;
    }
  }
  return (
    <Page
      title="Set up tax display rule"
      backAction={{
        content: "Management",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/tax-display/settings");
        },
      }}
      titleMetadata={badge}
      secondaryActions={
        id !== "new" &&
        action !== "duplicate" && (
          <Button onClick={handleActive} loading={isSaving ? true : undefined}>
            {taxForm.status ? "Deactivated" : "Active"}
          </Button>
        )
      }
    >
      <SaveBar open={isDirty || checkDirty}>
        <button
          variant="primary"
          onClick={handleSubmit(onSubmit)}
          loading={isSaving ? "true" : undefined}
        >
          Save
        </button>
        <button onClick={handleDiscard}>Discard</button>
      </SaveBar>
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            <Grid>
              <FormProvider {...methods}>
                <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 7, xl: 7 }}>
                  <BlockStack gap="400">
                    <SettingTaxDisplayRule />
                  </BlockStack>
                </Grid.Cell>
                <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 5, xl: 5 }}>
                  <PreviewTaxDisplay />
                </Grid.Cell>
              </FormProvider>
            </Grid>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
