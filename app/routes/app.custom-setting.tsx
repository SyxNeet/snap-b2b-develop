import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  data,
} from "@remix-run/node";
import { useLoaderData, useNavigation, useSubmit } from "@remix-run/react";
import { Card, Checkbox, Layout, Page } from "@shopify/polaris";
import { useField, useForm } from "@shopify/react-form";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { admin } = await authenticate.admin(request);

  const customSettingResponse = await admin.graphql(`{
    appInstallation {
      metafield(namespace: "setting", key: "custom-setting") {
        key
        jsonValue
      }
    }
  }`);

  const customSettingData = await customSettingResponse.json();

  return {
    customSetting: customSettingData.data.appInstallation.metafield?.jsonValue,
  };
}

export async function action({ request }: ActionFunctionArgs) {
  const { admin } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");

  switch (action) {
    case "upsert-setting": {
      await upsertAppMetafields({
        graphql: admin.graphql,
        key: "custom-setting",
        value: formData.get("data"),
        type: "json",
      });

      return {
        success: true,
        message: "Setting updated successfully",
      };
    }

    default:
      return data(
        {
          success: false,
          message: "Invalid action",
        },
        {
          status: 400,
        },
      );
  }
}

export default function Index() {
  const { customSetting } = useLoaderData<typeof loader>();
  const submitForm = useSubmit();
  const navigation = useNavigation();

  const { fields, submit } = useForm({
    fields: {
      reloadPageWhenVariantChange: useField(
        customSetting?.reloadPageWhenVariantChange ?? false,
      ),
    },
    onSubmit: async (fieldValues) => {
      const formData = new FormData();
      formData.append("action", "upsert-setting");
      formData.append("data", JSON.stringify(fieldValues));

      submitForm(formData, {
        method: "POST",
      });

      return {
        status: "success",
      };
    },
  });

  return (
    <Page
      title="Custom Setting"
      primaryAction={{
        content: "Save",
        onAction: () => {
          submit();
        },
        loading: navigation.state === "submitting",
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <Checkbox
              label="Reload page when variant change"
              checked={fields.reloadPageWhenVariantChange.value}
              onChange={(newChecked) => {
                fields.reloadPageWhenVariantChange.onChange(newChecked);
              }}
            />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
