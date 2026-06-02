import {
  json,
  type MetaFunction,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import {
  BlockStack,
  Box,
  Card,
  InlineGrid,
  Layout,
  Page,
} from "@shopify/polaris";
import { EmailAutomationCard } from "~/components/AutomationManagement/EmailAutomationCard";
import { RegistrationFormBuilderCard } from "~/components/RegistrationManagement/RegistrationFormBuilderCard";
import { RegistrationManagementCard } from "~/components/RegistrationManagement/RegistrationManagementCard";

import {
  getKlaviyoApiKey,
  updateKlaviyoApiKey,
  verifyKlaviyoApiKey,
} from "~/services/merchant.server";
import { authenticate } from "~/services/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const klaviyoApiKey = await getKlaviyoApiKey(session.shop);

  return {
    klaviyoApiKey,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const body: { apiKey: string; _action: "connect" | "disconnect" } =
    await request.json();
  const { apiKey, _action } = body;

  try {
    switch (_action) {
      case "connect":
        const response = await verifyKlaviyoApiKey(apiKey);
        updateKlaviyoApiKey(session.shop, apiKey);

        return json(
          {
            success: true,
            _action: _action,
            data: response,
          },
          { status: 200 },
        );
      case "disconnect":
        await updateKlaviyoApiKey(session.shop, null);
        return json(
          {
            success: true,
            _action: _action,
          },
          { status: 200 },
        );
      default:
        break;
    }
  } catch (error) {
    return json(
      {
        success: false,
        error: error.message,
      },
      { status: 400 },
    );
  }
};

export const meta: MetaFunction = () => {
  return [{ title: "Registration" }];
};
export default function Registration() {
  return (
    <Page title="Registration">
      <Box paddingBlockEnd="400">
        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              <div className="group hover:drop-shadow-xl transition-all duration-500">
                <Card roundedAbove="xs" padding="0">
                  <InlineGrid
                    gap={{ xs: "0", sm: "0", md: "0", lg: "0", xl: "0" }}
                    columns={{
                      xs: 1,
                      md: "2.5fr 4fr",
                      lg: "1.35fr 3fr",
                    }}
                  >
                    <RegistrationFormBuilderCard />
                  </InlineGrid>
                </Card>
              </div>

              <div className="group hover:drop-shadow-xl transition-all duration-500">
                <Card roundedAbove="xs" padding="0">
                  <InlineGrid
                    gap={{ xs: "0", sm: "0", md: "0", lg: "0", xl: "0" }}
                    columns={{
                      xs: 1,
                      md: "2.5fr 4fr",
                      lg: "1.35fr 3fr",
                    }}
                  >
                    <RegistrationManagementCard />
                  </InlineGrid>
                </Card>
              </div>

              <div className="group hover:drop-shadow-xl transition-all duration-500">
                <Card roundedAbove="xs" padding="0">
                  <InlineGrid
                    gap={{ xs: "0", sm: "0", md: "0", lg: "0", xl: "0" }}
                    columns={{
                      xs: 1,
                      md: "2.5fr 4fr",
                      lg: "1.35fr 3fr",
                    }}
                  >
                    <EmailAutomationCard />
                  </InlineGrid>
                </Card>
              </div>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
