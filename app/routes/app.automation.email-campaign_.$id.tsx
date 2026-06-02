import {
  json,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
} from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  BlockStack,
  Box,
  Card,
  Grid,
  List,
  Page,
  SkeletonBodyText,
  Text,
  TextField,
} from "@shopify/polaris";
import { getValues, notEmpty, useField, useForm } from "@shopify/react-form";
import { useEffect } from "react";
import EmailRecipientListField from "~/components/AutomationEmail/EmailRecipientListField";
import { ClientOnly } from "remix-utils/client-only";
import SendTestEmailModal from "~/components/AutomationEmail/SendTestEmailModal";
import { RichTextEditor } from "~/components/common/RichTextEditor/RichTextEditor.client";
import { getB2bEmailById, updateB2bEmail } from "~/services/mail.server";
import { authenticate } from "~/services/shopify.server";
import { SAVE_BAR_ID } from "~/utils/constants";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const {
    session: { shop },
  } = await authenticate.admin(request);
  const { id } = params;
  const email = await getB2bEmailById(shop, +(id as any));
  if (!email) throw new Error("Email not found");
  return json({ email });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  try {
    const {
      session: { shop },
    } = await authenticate.admin(request);
    const { id, subject, body, to, cc } = await request.json();

    await updateB2bEmail(shop, id, { subject, body, to, cc });

    return json({ success: true });
  } catch (error) {
    console.error(error);
    return json({ success: false });
  }
};

export default function Email() {
  const { email } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const appBridge = (globalThis as any).shopify;

  const submitForm = useSubmit();
  const navigation = useNavigation();
  const navigate = useNavigate();

  const showSendTestEmailModal = useField(false);

  const { fields, submit, reset, dirty } = useForm({
    fields: {
      subject: useField<string>({
        validates: [notEmpty("Cannot leave blank")],
        value: email.subject,
      }),
      body: useField<string>({
        value: email.body,
        validates: [
          notEmpty("Cannot leave blank"),
          (value) => {
            if (value === "<p><br></p>") {
              return "Cannot leave blank";
            }
          },
        ],
      }),
      to: useField<string[]>(email.to),
      cc: useField<string[]>(email.cc),
    },
    onSubmit: async ({ body, subject, to, cc }) => {
      const recipientsToSave = email.type === "B1" ? to : email.to;
      const ccToSave = email.type === "B1" ? cc : email.cc;

      submitForm(
        {
          body,
          cc: ccToSave,
          subject,
          to: recipientsToSave,
          id: email.id,
        },
        {
          method: "POST",
          encType: "application/json",
        },
      );
      return { status: "success" };
    },
  });
  const { body, subject, to, cc } = fields;
  const isMerchantEmail = email.type === "B1";

  useEffect(() => {
    if (actionData?.success) {
      appBridge.toast.show("Setting saved");
      appBridge.saveBar.hide(SAVE_BAR_ID).then(() => {
        navigate("/app/automation/email-campaign");
      });
    }
  }, [actionData, navigate]);

  return (
    <Page
      title="Edit email"
      backAction={{
        content: "Email campaign",
        onAction() {
          appBridge.saveBar.leaveConfirmation().then(() => {
            navigate("/app/automation/email-campaign");
          });
        },
      }}
      primaryAction={{
        content: "Send test email",
        onAction() {
          showSendTestEmailModal.onChange(true);
        },
      }}
    >
      <SaveBar id={SAVE_BAR_ID} open={dirty}>
        <button
          variant="primary"
          onClick={submit}
          loading={navigation.state !== "idle" ? "true" : undefined}
        ></button>
        <button
          onClick={() => {
            reset();
          }}
          disabled={navigation.state !== "idle"}
        ></button>
      </SaveBar>

      <Box paddingBlockEnd="600">
        <Grid>
          <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
            <div className="p-2 rounded-lg bg-white shadow">
              <BlockStack gap="400">
                {isMerchantEmail && (
                  <BlockStack gap="400">
                    <Text as="h3" variant="headingSm">
                      Merchant recipients
                    </Text>

                    <EmailRecipientListField
                      label="To"
                      helpText="Add one or more merchant email addresses."
                      value={to.value}
                      onChange={to.onChange}
                    />

                    <EmailRecipientListField
                      label="Cc"
                      helpText="Optional copy recipients."
                      value={cc.value}
                      onChange={cc.onChange}
                    />
                  </BlockStack>
                )}

                <TextField
                  label={
                    <Text as="p" variant="bodyMd" fontWeight="medium">
                      Subject
                    </Text>
                  }
                  value={subject.value}
                  onChange={subject.onChange}
                  autoComplete="off"
                  error={subject.error}
                />

                <BlockStack gap="100">
                  <Text as="p" variant="bodyMd" fontWeight="medium">
                    Email body
                  </Text>
                  <ClientOnly
                    fallback={
                      <BlockStack gap="100">
                        <Text as="p">Notification template - loading...</Text>
                        <div className="quill">
                          <Box
                            padding="300"
                            paddingBlockStart="400"
                            paddingBlockEnd="1000"
                          >
                            <SkeletonBodyText lines={6} />
                          </Box>
                        </div>
                      </BlockStack>
                    }
                  >
                    {() => (
                      <RichTextEditor
                        labelHidden
                        placeholder="Enter text..."
                        onChange={body.onChange}
                        value={body.value}
                        error={body.error}
                        preserveWhitespace
                        modules={{
                          toolbar: {
                            container: [
                              [{ header: [1, 2, 3, 4, 5, false] }],
                              // [{ size: ["small", false, "large", "huge"] }], // custom dropdown
                              [{ color: [] }, { background: [] }],
                              [{ align: [] }],
                              ["bold", "italic", "underline", "strike"], // toggled buttons
                              [
                                { list: "ordered" },
                                { list: "bullet" },
                                { list: "check" },
                                { indent: "-1" },
                                { indent: "+1" },
                              ],
                              ["link"],
                              ["clean"],
                            ],
                          },
                        }}
                      />
                    )}
                  </ClientOnly>
                </BlockStack>
              </BlockStack>
            </div>
          </Grid.Cell>

          <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
            <Card roundedAbove="xs">
              <BlockStack gap="400">
                <Text as="h3" variant="headingSm">
                  Attributes/Variables
                </Text>
                <Text as="p" variant="bodyMd">
                  You can use these attributes in your email subject and body
                  for personalization:
                </Text>
                <List type="bullet">
                  <List.Item>
                    {"{first_name}"}: First name of customer
                  </List.Item>
                  <List.Item>{"{last_name}"}: Last name of customer</List.Item>
                  <List.Item>{`{email}`}: Email of B2B customers</List.Item>
                  <List.Item>{`{store_name}`}: Name of store</List.Item>
                  <List.Item>
                    {`{store_email}`}: Email of store registered with Shopify
                  </List.Item>
                </List>
              </BlockStack>
            </Card>
          </Grid.Cell>
        </Grid>
      </Box>
      {showSendTestEmailModal.value && (
        <SendTestEmailModal
          emailTemplate={getValues(fields) as any}
          onClose={() => showSendTestEmailModal.onChange(false)}
        />
      )}
    </Page>
  );
}
