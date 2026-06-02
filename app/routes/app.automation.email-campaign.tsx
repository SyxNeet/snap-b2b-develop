import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Button,
  Card,
  IndexTable,
  InlineStack,
  Page,
  Text,
} from "@shopify/polaris";
import { EditIcon, SendIcon } from "@shopify/polaris-icons";
import { useField } from "@shopify/react-form";
import { Fragment, useEffect } from "react";
import SendTestEmailModal from "~/components/AutomationEmail/SendTestEmailModal";
import BannerAfterIntegratedKlaviyo from "~/components/AutomationManagement/BannerAfterIntegratedKlaviyo";
import BannerBeforeIntegratedKlaviyo from "~/components/AutomationManagement/BannerBeforeIntegratedKlaviyo";
import { IntegrateKlaviyoModal } from "~/components/AutomationManagement/IntegrateKlaviyoModal";
import { Switch } from "~/components/common/Switch";
import prisma from "~/services/db.server";
import { getAllB2bEmails, updateB2bEmail } from "~/services/mail.server";
import { authenticate } from "~/services/shopify.server";
import { type B2bEmail } from "~/utils/interfaces/automation-email";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const {
    session: { shop },
  } = await authenticate.admin(request);
  const [emails, merchant] = await Promise.all([
    getAllB2bEmails(shop),
    prisma.merchant.findFirst({
      where: { shop },
      select: {
        emailCount: true,
        emailCountResetDate: true,
        klaviyoApiKey: true,
        subscriptionPlan: true,
      },
    }),
  ]);
  return json({
    emails,
    emailCount: (Date.now() >
    new Date(merchant?.emailCountResetDate as any).getTime()
      ? 0
      : merchant?.emailCount) as number,
    klaviyoApiKey: merchant?.klaviyoApiKey,
    subscriptionPlan: merchant?.subscriptionPlan || "free",
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const {
      session: { shop },
    } = await authenticate.admin(request);
    const {
      data: { id, status },
    } = await request.json();
    await updateB2bEmail(shop, id, { status });
    return {
      success: true,
      message: status ? "Email activated" : "Email deactivated",
    };
  } catch (error) {
    console.error(error);
    return json({
      success: false,
      error: error instanceof Error ? error.message : JSON.stringify(error),
    });
  }
};
export default function EmailCampaign() {
  const { emails, emailCount, klaviyoApiKey, subscriptionPlan } =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const navigate = useNavigate();

  const testEmailTemplate = useField<undefined | B2bEmail>(undefined);
  const showIntegrateKlaviyoModal = useField(false);

  useEffect(() => {
    if (fetcher.data?.success) {
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.data]);

  return (
    <Page
      title="Email campaign"
      backAction={{ content: "Automation", url: "/app/registration" }}
    >
      <BlockStack gap="400">
        {klaviyoApiKey ? (
          <BannerAfterIntegratedKlaviyo />
        ) : (
          <BannerBeforeIntegratedKlaviyo
            emailCount={emailCount}
            showIntegrateKlaviyoModal={showIntegrateKlaviyoModal}
            subscriptionPlan={subscriptionPlan}
          />
        )}

        <Card padding="0" roundedAbove="xs">
          <IndexTable
            selectable={false}
            resourceName={{
              singular: "form",
              plural: "forms",
            }}
            itemCount={emails.length}
            headings={[
              { id: "column-header--title", title: "Subject" },
              { id: "column-header--send", title: "Send to" },
              {
                id: "column-header--status",
                title: "Status",
              },
              {
                id: "column-header--action",

                title: "Action",
                alignment: "end",
              },
            ]}
          >
            {emails.map((email, emailIndex) => {
              return (
                <Fragment key={email.id}>
                  <IndexTable.Row
                    key={email.id}
                    rowType="data"
                    id={`title-${email.id}`}
                    position={emailIndex}
                    accessibilityLabel={`Select all forms which have title ${email.subject}`}
                  >
                    <IndexTable.Cell
                      className="w-[45%]"
                      scope="col"
                      id={`title-${email.id}`}
                      key={`title-${email.id}`}
                    >
                      <Box paddingBlock="150" width="300px">
                        <Text
                          variant="bodyMd"
                          as="p"
                          fontWeight="medium"
                          truncate
                        >
                          {email.subject}
                        </Text>
                      </Box>
                    </IndexTable.Cell>
                    <IndexTable.Cell
                      scope="col"
                      id={`send-${email.id}`}
                      key={`send-${email.id}`}
                    >
                      <Text variant="bodyMd" as="p">
                        {email.type === "B1" ? "Merchant" : "Customer"}
                      </Text>
                    </IndexTable.Cell>
                    <IndexTable.Cell
                      scope="col"
                      id={`status-${email.id}`}
                      key={`status-${email.id}`}
                    >
                      <div onClick={(e) => e.stopPropagation()}>
                        <Switch
                          checked={email.status}
                          onChange={(value: boolean) => {
                            fetcher.submit(
                              {
                                action: "update",
                                data: { id: email.id, status: value },
                              },
                              {
                                method: "put",
                                encType: "application/json",
                              },
                            );
                          }}
                        />
                      </div>
                    </IndexTable.Cell>
                    <IndexTable.Cell key={`action-${email.id}`}>
                      <div onClick={(e) => e.stopPropagation()}>
                        <InlineStack
                          gap="100"
                          blockAlign="center"
                          align="end"
                          wrap={false}
                        >
                          <Button
                            loading={false}
                            icon={EditIcon}
                            variant="plain"
                            onClick={() => {
                              navigate(
                                `/app/automation/email-campaign/${email.id}`,
                              );
                            }}
                          />
                          <Button
                            loading={false}
                            icon={SendIcon}
                            variant="plain"
                            onClick={() => {
                              testEmailTemplate.onChange(email);
                            }}
                          />
                        </InlineStack>
                      </div>
                    </IndexTable.Cell>
                  </IndexTable.Row>
                </Fragment>
              );
            })}
          </IndexTable>
        </Card>
      </BlockStack>

      {testEmailTemplate.value && (
        <SendTestEmailModal
          emailTemplate={testEmailTemplate.value}
          onClose={() => {
            testEmailTemplate.onChange(undefined);
          }}
        />
      )}
      {showIntegrateKlaviyoModal.value && (
        <IntegrateKlaviyoModal
          onClose={() => {
            showIntegrateKlaviyoModal.onChange(false);
          }}
        />
      )}
    </Page>
  );
}
