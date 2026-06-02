import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
import {
  json,
  useLoaderData,
  useNavigate,
  useNavigation,
} from "@remix-run/react";
import { Box, Layout, Page } from "@shopify/polaris";
import EmptyShippingRuleList from "~/components/ShippingRuleList/EmptyShippingRuleList";
import IndexTableShippingRule from "~/components/ShippingRuleList/IndexTableShippingRule";
import {
  bulkActivateShippingRule,
  bulkDeactivateShippingRule,
  bulkDeleteShippingRule,
  getAllShippingRules,
} from "~/services/shipping-rule.server";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";

export type ShippingRuleListLoaderData = Awaited<ReturnType<typeof loader>>;
export type ShippingRuleListActionData = Awaited<ReturnType<typeof action>>;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const shippingRules = await getAllShippingRules(session.shop);

  return {
    shippingRules,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);

  const formData = await request.formData();
  const action = formData.get("action");
  const requestData = JSON.parse(formData.get("data") as string);

  const response: any = {};

  if (action === "bulkDelete") {
    await bulkDeleteShippingRule(session.shop, requestData);

    response.success = true;
    response.message = "Delete shipping rule successfully";
  }

  if (action === "bulkActivate") {
    await bulkActivateShippingRule(session.shop, requestData);

    response.success = true;
    response.message = "Activate shipping rule successfully";
  }

  if (action === "bulkDeactivate") {
    await bulkDeactivateShippingRule(session.shop, requestData);

    response.success = true;
    response.message = "Deactivate shipping rule successfully";
  }

  const shippingRules = await getAllShippingRules(session.shop);

  await upsertAppMetafields({
    graphql: admin.graphql,
    key: "shipping-rules",
    value: JSON.stringify(shippingRules),
    type: "json",
  });

  return json(response, {
    status: response.success ? 200 : 400,
  });
};

export const meta: MetaFunction = () => {
  return [{ title: "Shipping-rule-list" }];
};
const ShippingRuleList = () => {
  const navigate = useNavigate();
  const loaderData = useLoaderData<ShippingRuleListLoaderData>();
  const navigation = useNavigation();

  return (
    <Page
      fullWidth={loaderData.shippingRules.length > 0}
      title="Shipping rule list"
      backAction={{
        content: "Management",
        onAction: () => {
          navigate("/app/price/manage");
        },
      }}
      primaryAction={{
        content: "Create new rule",
        onAction: () => {
          navigate("/app/shipping-rules/new");
        },
        loading:
          navigation.state === "loading" &&
          navigation.location?.pathname.split("/").pop() === "new",
      }}
    >
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            {loaderData.shippingRules.length > 0 ? (
              <IndexTableShippingRule />
            ) : (
              <EmptyShippingRuleList />
            )}
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
};

export default ShippingRuleList;
