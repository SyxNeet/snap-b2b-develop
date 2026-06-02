import {
  useActionData,
  useFetcher,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { Box, Card, Layout, Page } from "@shopify/polaris";
import SyncTax from "~/components/TaxDisplay/GeneralTax/SyncTax";
import {
  compareTaxRate,
  createTaxRateMetafield,
  getCollectionData,
  getTaxData,
  getTaxRateDate,
  upsertTaxRate,
} from "~/services/taxDisplay.server";
import { authenticate } from "~/services/shopify.server";
import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { FormProvider, useForm } from "react-hook-form";
import { useEffect } from "react";
import { SaveBar } from "@shopify/app-bridge-react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const data = await getTaxData(admin, session);
  const countries = data?.data?.data?.map((country: any) => ({
    id: country.id,
    name: country.name,
    code: country.code,
    tax_rates: country.tax,
    collectionData: [],
  }));
  const taxRate = await getTaxRateDate(session.shop);
  const collections = await getCollectionData(admin, session);
  const taxRateList = await compareTaxRate(
    countries,
    (taxRate?.data as any[]) || [],
  );

  const a = await upsertTaxRate(session.shop, taxRateList);
  await createTaxRateMetafield(admin.graphql, a);
  return json({
    countries: taxRateList,
    collections,
    // dataRest: countries,
    // shop,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action");
  const data = formData.get("data");
  if (action === "save") {
    const taxRate = await upsertTaxRate(
      session.shop,
      JSON.parse(data as string),
    );
    await createTaxRateMetafield(admin.graphql, taxRate);
    return { success: true, data: taxRate };
  }
  return { success: true };
};

export default function SettingTaxDisplayRule() {
  const navigate = useNavigate();
  const actionData = useActionData<typeof action>();
  const { countries, collections } = useLoaderData<typeof loader>();

  const method = useForm({
    defaultValues: { country: countries },
  });
  const submit = useSubmit();
  const fetcher = useFetcher<any>();
  const navigation = useNavigation();
  const isSaving = navigation.state === "submitting";
  const {
    handleSubmit,
    formState: { isDirty },
    reset,
  } = method;

  useEffect(() => {
    if (actionData) {
      if (actionData.success) {
        shopify.toast.show("Tax setting saved successfully");
        const currentValues = method.getValues();
        reset({
          country: currentValues.country,
        });
      } else {
        shopify.toast.show("Tax setting saved failed");
      }
    }
  }, [actionData, method, reset]);

  useEffect(() => {
    if (fetcher.data && fetcher.data.countries) {
      reset({
        country: fetcher.data?.countries,
      });
    }
  }, [fetcher.data, reset]);

  const handleDiscard = () => {
    reset({
      country: countries,
    });
  };

  const onSubmit = (data: any) => {
    const formData = new FormData();
    formData.append("action", "save");
    formData.append("data", JSON.stringify(data?.country));
    submit(formData, {
      method: "POST",
    });
  };

  return (
    <Page
      title="Tax rates"
      backAction={{
        content: "Management",
        onAction: async () => {
          navigate("/app/tax-display/settings");
        },
      }}
    >
      <SaveBar open={isDirty}>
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
            <Card roundedAbove="xs">
              <FormProvider {...method}>
                <SyncTax
                  collections={collections}
                  sync={() => {
                    fetcher.load("/app/tax-display/setting/tax-rates");
                  }}
                  loading={fetcher.state === "loading"}
                />
              </FormProvider>
            </Card>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
