import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { SaveBar } from "@shopify/app-bridge-react";
import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  InlineGrid,
  Layout,
  Page,
  RangeSlider,
  Text,
} from "@shopify/polaris";
import { useState } from "react";
import { ColorPicker } from "~/components/common/ColorPicker";
import { dataDefaultB2BTranslate } from "./app.translation/defaultData";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";

export type TaxExemptFormStyleSettings = {
  enabled: boolean;
  errorColor: string;
  successColor: string;
  titleColor: string;
  subtitleColor: string;
  backgroundColor: string;
  borderColor: string;
  borderRadiusPx: number;
  borderWidthPx: number;
};

const DEFAULT_FORM_STYLES: TaxExemptFormStyleSettings = {
  enabled: true,
  errorColor: "#D32F2F",
  successColor: "#0C5132",
  titleColor: "#323232",
  subtitleColor: "#616161",
  backgroundColor: "#F1F1F1",
  borderColor: "#C2C2C2",
  borderRadiusPx: 10,
  borderWidthPx: 0,
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  try {
    const response = await admin.graphql(`
      #graphql
      query TaxExemptFormStyles {
        currentAppInstallation {
          metafield(namespace: "setting", key: "setting-tax-exempt-form") {
            value
          }
        }
        shop {
          metafield(namespace: "b2b_setting", key: "b2b_translation_general") {
            value
          }
        }
      }
    `);

    const result = await response.json();
    const raw = result?.data?.currentAppInstallation?.metafield?.value ?? null;
    const rawTranslations = result?.data?.shop?.metafield?.value ?? null;

    let parsed: Partial<TaxExemptFormStyleSettings> | null = null;
    if (raw) {
      try {
        parsed = JSON.parse(raw as string);
      } catch {
        parsed = null;
      }
    }

    const formStyles: TaxExemptFormStyleSettings = {
      ...DEFAULT_FORM_STYLES,
      ...(parsed || {}),
    };

    let translationQuickOrderFormItem: any = null;
    if (rawTranslations) {
      try {
        const parsedTranslations = JSON.parse(rawTranslations as string);
        translationQuickOrderFormItem =
          parsedTranslations?.translations?.Default?.taxSettings?.[0] ?? null;
      } catch {
        translationQuickOrderFormItem = null;
      }
    }

    return json({ formStyles, translationQuickOrderFormItem });
  } catch {
    return json({
      formStyles: DEFAULT_FORM_STYLES,
      translationQuickOrderFormItem: null,
    });
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  if (request.method !== "POST") return json({ success: false });
  try {
    const body = (await request.json()) as {
      formStyles?: Partial<TaxExemptFormStyleSettings>;
    };
    const formStyles: TaxExemptFormStyleSettings = {
      ...DEFAULT_FORM_STYLES,
      ...(body.formStyles || {}),
    };

    await upsertAppMetafields({
      graphql: admin.graphql,
      key: "setting-tax-exempt-form",
      value: JSON.stringify(formStyles),
      type: "json",
    });

    return json({ success: true, formStyles });
  } catch {
    return json({ success: false });
  }
};

export default function TaxExemptFormSettings() {
  const navigate = useNavigate();
  const { formStyles: initialStyles, translationQuickOrderFormItem } =
    useLoaderData<typeof loader>();
  const [formStyles, setFormStyles] =
    useState<TaxExemptFormStyleSettings>(initialStyles);
  const [savedStyles, setSavedStyles] =
    useState<TaxExemptFormStyleSettings>(initialStyles);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingEnabled, setIsTogglingEnabled] = useState(false);

  const defaultQuickOrderFormItem =
    dataDefaultB2BTranslate?.translations?.Default?.quickOrderForm?.[0] || {};

  const previewQuickOrderFormItem = {
    ...(defaultQuickOrderFormItem as any),
    ...(translationQuickOrderFormItem || {}),
  };

  const updateStyle = <K extends keyof TaxExemptFormStyleSettings>(
    key: K,
    value: TaxExemptFormStyleSettings[K],
  ) => {
    setFormStyles((prev) => ({ ...prev, [key]: value }));
  };

  const isDirty = JSON.stringify(formStyles) !== JSON.stringify(savedStyles);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const response = await fetch("/app/tax-exempt/form-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ formStyles }),
      });
      let data: any = null;
      try {
        data = await response.json();
      } catch {
        // If there is no JSON body, still treat 2xx as success
      }

      if (response.ok && data?.success !== false) {
        // Mark current state as saved so SaveBar can close
        setSavedStyles(formStyles);

        // Show toast if available in the embedded app context
        if (typeof window !== "undefined") {
          const anyWindow = window as any;
          if (anyWindow.shopify?.toast) {
            anyWindow.shopify.toast.show("Tax exempt form settings saved");
          } else if (
            typeof (window as any).shopify?.toast === "undefined" &&
            !data
          ) {
            // Fallback for local/dev where toast is not available
            // eslint-disable-next-line no-alert
            alert("Tax exempt form settings saved");
          }
        }
      } else {
        console.error("Failed to save tax exempt form settings", data);
      }
    } catch (error) {
      console.error("Failed to save tax exempt form settings", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    // Revert to last saved state
    setFormStyles(savedStyles);
  };

  const handleToggleEnabled = async () => {
    try {
      setIsTogglingEnabled(true);
      const nextEnabled = !savedStyles.enabled;
      const nextStyles: TaxExemptFormStyleSettings = {
        ...savedStyles,
        enabled: nextEnabled,
      };

      const response = await fetch("/app/tax-exempt/form-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ formStyles: nextStyles }),
      });

      let data: any = null;
      try {
        data = await response.json();
      } catch {
        // Ignore JSON parse error for empty body
      }

      if (response.ok && data?.success !== false) {
        setSavedStyles(nextStyles);
        setFormStyles(nextStyles);

        if (typeof window !== "undefined") {
          const anyWindow = window as any;
          const message = nextEnabled
            ? "Tax exempt form activated"
            : "Tax exempt form deactivated";
          if (anyWindow.shopify?.toast) {
            anyWindow.shopify.toast.show(message);
          } else if (!data) {
            // eslint-disable-next-line no-alert
            alert(message);
          }
        }
      } else {
        console.error("Failed to toggle tax exempt form enabled status", data);
      }
    } catch (error) {
      console.error("Failed to toggle tax exempt form enabled status", error);
    } finally {
      setIsTogglingEnabled(false);
    }
  };

  return (
    <Page
      title="Tax Exempt Form Settings"
      backAction={{
        content: "Tax exemption",
        onAction: () => navigate("/app/tax-exempt"),
      }}
      secondaryActions={
        <Button onClick={handleToggleEnabled} loading={isTogglingEnabled}>
          {savedStyles.enabled ? "Deactivate" : "Active"}
        </Button>
      }
    >
      <SaveBar open={isDirty}>
        <button
          variant="primary"
          onClick={handleSave}
          loading={isSaving ? "true" : undefined}
        >
          Save
        </button>
        <button onClick={handleDiscard}>Discard</button>
      </SaveBar>

      <Layout>
        <Layout.Section variant="oneHalf">
          <Card roundedAbove="xs">
            <BlockStack gap="400">
              <Text as="h2" variant="headingSm">
                Settings
              </Text>
              <Bleed marginInline="400">
                <Divider />
              </Bleed>
              <BlockStack gap="300">
                <BlockStack gap="200">
                  <Text as="h3" variant="headingXs">
                    Color
                  </Text>
                  <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                    <BlockStack gap="200">
                      <ColorPicker
                        label="Error color"
                        color={formStyles.errorColor}
                        onchangeColor={(v) => updateStyle("errorColor", v)}
                      />
                      <ColorPicker
                        label="Title color"
                        color={formStyles.titleColor}
                        onchangeColor={(v) => updateStyle("titleColor", v)}
                      />
                      <ColorPicker
                        label="Background color"
                        color={formStyles.backgroundColor}
                        onchangeColor={(v) => updateStyle("backgroundColor", v)}
                      />
                    </BlockStack>
                    <BlockStack gap="200">
                      <ColorPicker
                        label="Success color"
                        color={formStyles.successColor}
                        onchangeColor={(v) => updateStyle("successColor", v)}
                      />
                      <ColorPicker
                        label="Subtitle color"
                        color={formStyles.subtitleColor}
                        onchangeColor={(v) => updateStyle("subtitleColor", v)}
                      />
                      <ColorPicker
                        label="Border color"
                        color={formStyles.borderColor}
                        onchangeColor={(v) => updateStyle("borderColor", v)}
                      />
                    </BlockStack>
                  </InlineGrid>
                </BlockStack>

                <BlockStack gap="200">
                  <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                    <RangeSlider
                      label="Border radius"
                      value={formStyles.borderRadiusPx}
                      min={0}
                      max={24}
                      onChange={(v) =>
                        updateStyle(
                          "borderRadiusPx",
                          typeof v === "number"
                            ? v
                            : Array.isArray(v)
                              ? v[0]
                              : 0,
                        )
                      }
                      output
                      suffix={
                        <span
                          style={{
                            minWidth: 32,
                            textAlign: "right",
                          }}
                        >
                          {formStyles.borderRadiusPx}px
                        </span>
                      }
                    />
                    <RangeSlider
                      label="Border width"
                      value={formStyles.borderWidthPx}
                      min={0}
                      max={8}
                      onChange={(v) =>
                        updateStyle(
                          "borderWidthPx",
                          typeof v === "number"
                            ? v
                            : Array.isArray(v)
                              ? v[0]
                              : 0,
                        )
                      }
                      output
                      suffix={
                        <span
                          style={{
                            minWidth: 32,
                            textAlign: "right",
                          }}
                        >
                          {formStyles.borderWidthPx}px
                        </span>
                      }
                    />
                  </InlineGrid>
                </BlockStack>
              </BlockStack>
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneHalf">
          <Card roundedAbove="xs">
            <BlockStack gap="400">
              <Text as="h2" variant="headingSm">
                Preview
              </Text>
              <Box
                padding="400"
                background="bg-surface-secondary"
                borderRadius="200"
                borderWidth="025"
                borderColor="border"
              >
                <BlockStack gap="300">
                  <Text as="h3" variant="headingMd">
                    {(previewQuickOrderFormItem as any)?.cartTitle || "My Cart"}
                  </Text>
                  <div
                    style={{
                      padding: 16,
                      backgroundColor: formStyles.backgroundColor,
                      border: `${formStyles.borderWidthPx}px solid ${formStyles.borderColor}`,
                      borderRadius: `${formStyles.borderRadiusPx}px`,
                    }}
                  >
                    <BlockStack gap="200">
                      <div style={{ color: formStyles.titleColor }}>
                        <Text as="p" variant="bodySm" fontWeight="semibold">
                          {(previewQuickOrderFormItem as any)?.taxExemption ||
                            "Tax Exemption"}
                        </Text>
                      </div>
                      <div style={{ color: formStyles.subtitleColor }}>
                        <Text as="p" variant="bodySm" tone="subdued">
                          {(previewQuickOrderFormItem as any)
                            ?.taxExemptionSubtitle ||
                            "(VAT will be deducted at the next step)"}
                        </Text>
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          display: "flex",
                          gap: 8,
                        }}
                      >
                        <div
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: `1px solid ${formStyles.borderColor}`,
                            backgroundColor: "#ffffff",
                            fontSize: 13,
                            color: "#323232",
                          }}
                        >
                          EU
                        </div>
                        <div
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: `1px solid ${formStyles.borderColor}`,
                            backgroundColor: "#ffffff",
                            fontSize: 13,
                            color: "#323232",
                          }}
                        >
                          Australia
                        </div>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        <div
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: `1px solid ${formStyles.borderColor}`,
                            backgroundColor: "#ffffff",
                            fontSize: 13,
                            color: "#9C9C9C",
                          }}
                        >
                          {(previewQuickOrderFormItem as any)
                            ?.taxExemptionVatPlaceholder || "Enter VAT Number"}
                        </div>
                      </div>
                      <div
                        style={{
                          color: formStyles.successColor,
                          textAlign: "right",
                        }}
                      >
                        <Text as="p" variant="bodySm">
                          {(previewQuickOrderFormItem as any)
                            ?.taxExemptionValidated ||
                            "Your VAT Number has been validated."}
                        </Text>
                      </div>
                      <div
                        style={{
                          color: formStyles.errorColor,
                          textAlign: "right",
                        }}
                      >
                        <Text as="p" variant="bodySm">
                          {(previewQuickOrderFormItem as any)
                            ?.taxExemptionVatRequired ||
                            "Please enter a valid tax ID number to proceed to checkout."}
                        </Text>
                      </div>
                    </BlockStack>
                  </div>
                  <button
                    type="button"
                    style={{
                      marginTop: "12px",
                      width: "100%",
                      padding: "12px 16px",
                      backgroundColor: formStyles.titleColor,
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: `5px`,
                      fontSize: "14px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    {(previewQuickOrderFormItem as any)?.checkout ||
                      "Check out"}
                  </button>
                </BlockStack>
              </Box>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
