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
  Banner,
  BlockStack,
  Bleed,
  Box,
  Button,
  Card,
  Checkbox,
  ChoiceList,
  Divider,
  Grid,
  InlineStack,
  Layout,
  Page,
  Tag,
  Text,
  TextField,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import { FormProvider, useForm, Controller } from "react-hook-form";
import type { TaxExemptFormData } from "~/interfaces/taxExempt";
import { AutoCompleteCustomerTags } from "~/components/PriceSettingB2B/AppliedCustomers/AutoCompleteCustomerTag";
import SelectSpecificCustomer from "~/components/common/SelectSpecificCustomer";
import { authenticate } from "~/services/shopify.server";

// Normalize stored customer { id, userName?, email? } to node shape for SelectSpecificCustomer display
function toNodeShape(c: {
  id: string;
  userName?: string;
  email?: string;
  displayName?: string;
  defaultEmailAddress?: { emailAddress?: string };
}) {
  return {
    id: c.id,
    displayName: c.userName ?? c.displayName ?? "",
    defaultEmailAddress: {
      emailAddress: c.email ?? c.defaultEmailAddress?.emailAddress ?? "",
    },
  };
}
// From modal selection (node shape) to stored shape
function toStoredShape(
  nodes: {
    id: string;
    displayName?: string;
    defaultEmailAddress?: { emailAddress?: string };
  }[],
) {
  return nodes.map((n) => ({
    id: n.id,
    userName: n.displayName ?? "",
    email: n.defaultEmailAddress?.emailAddress ?? "",
  }));
}

// EU VAT countries (EU + Northern Ireland XI)
const EU_VAT_COUNTRIES: { code: string; name: string }[] = [
  { code: "AT", name: "Austria" },
  { code: "BE", name: "Belgium" },
  { code: "BG", name: "Bulgaria" },
  { code: "HR", name: "Croatia" },
  { code: "CY", name: "Cyprus" },
  { code: "CZ", name: "Czech Republic" },
  { code: "DK", name: "Denmark" },
  { code: "EE", name: "Estonia" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "EL", name: "Greece" },
  { code: "HU", name: "Hungary" },
  { code: "IE", name: "Ireland" },
  { code: "IT", name: "Italy" },
  { code: "LV", name: "Latvia" },
  { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" },
  { code: "MT", name: "Malta" },
  { code: "NL", name: "Netherlands" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "RO", name: "Romania" },
  { code: "SK", name: "Slovakia" },
  { code: "SI", name: "Slovenia" },
  { code: "ES", name: "Spain" },
  { code: "SE", name: "Sweden" },
  { code: "XI", name: "Northern Ireland" },
];
import { ensureAutomaticDiscountAppExists } from "~/services/b2b-pricing.server";
import {
  activeTaxExemptSetting,
  createTaxExemptSetting,
  getTaxExemptSettingById,
  updateTaxExemptSetting,
  upsertTaxExemptMetafield,
} from "~/services/taxExempt.server";

const DEFAULT_FORM: TaxExemptFormData = {
  status: true,
  name: "",
  priority: 0,
  applyCustomers: {
    type: ["all_customers"],
    tagValue: [],
    customerValue: [],
    excludeEnabled: false,
    excludeCustomers: [],
  },
  config: {
    addDiscountToExcludeTax: false,
    vatApis: [],
    autoAddTags: [],
    vatExemptRequired: true,
    autoExemptForValidVat: true,
    euCountries: [],
  },
};

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const { id } = params;
  const url = new URL(request.url);
  const duplicate = url.searchParams.get("duplicate");

  let form: TaxExemptFormData = { ...DEFAULT_FORM };

  if (id && id !== "new") {
    const existing = await getTaxExemptSettingById(session.shop, Number(id));
    if (existing) {
      form = {
        id: existing.id,
        status: existing.status,
        name: existing.name,
        priority: existing.priority,
        applyCustomers:
          (existing.applyCustomers as TaxExemptFormData["applyCustomers"]) ??
          form.applyCustomers,
        config: (existing.config as TaxExemptFormData["config"]) ?? form.config,
      };
      if (duplicate) {
        form.id = undefined;
        form.name = `${form.name} (Copy)`;
      }
    }
  }

  return json({
    form,
    id: id ?? "new",
    action: duplicate ? "duplicate" : id === "new" ? "create" : "update",
  });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const { id } = params;
  const formData = await request.formData();
  const actionType = formData.get("action");
  const dataRaw = formData.get("data");

  if (actionType === "active" && id && id !== "new") {
    const result = await activeTaxExemptSetting(session.shop, Number(id));
    await upsertTaxExemptMetafield(session.shop, admin.graphql);
    await ensureAutomaticDiscountAppExists(session.shop, admin.graphql);
    return json({ success: result?.success ?? false, error: result?.error });
  }

  if (actionType === "save" && dataRaw) {
    const data: TaxExemptFormData = JSON.parse(dataRaw as string);
    const isDuplicate = formData.get("duplicate") === "true";
    if (id === "new" || !id || isDuplicate) {
      const result = await createTaxExemptSetting(session.shop, data);
      if (!result?.success) {
        return json({ success: false, error: result?.error });
      }
    } else {
      const result = await updateTaxExemptSetting(
        session.shop,
        Number(id),
        data,
      );
      if (!result?.success) {
        return json({ success: false, error: result?.error });
      }
    }
    await upsertTaxExemptMetafield(session.shop, admin.graphql);
    await ensureAutomaticDiscountAppExists(session.shop, admin.graphql);
    return json({ success: true });
  }

  return json({ success: false, error: "Invalid action" });
};

export default function TaxExemptDetail() {
  const { form, id, action } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigate = useNavigate();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSaving = navigation.state === "submitting";
  const [checkDirty, setCheckDirty] = useState(action === "duplicate");

  const methods = useForm<TaxExemptFormData>({
    defaultValues: form,
  });

  const {
    handleSubmit,
    formState: { isDirty },
    setError,
    setValue,
    reset,
    watch,
  } = methods;

  const [infoHowItWorksDismissed, setInfoHowItWorksDismissed] = useState(false);
  const [autoAddTagInput, setAutoAddTagInput] = useState("");

  useEffect(() => {
    if (actionData) {
      if ((actionData as any).success) {
        shopify.toast.show("Tax exempt rule saved successfully");
        setCheckDirty(false);
        reset();
        navigate("/app/tax-exempt", { replace: true });
      } else {
        const err = (actionData as any).error;
        if (typeof err === "string" && err.startsWith("PRIORITY_EXIST")) {
          setError("priority", {
            type: "manual",
            message: err.split("-").pop() ?? err,
          });
        } else if (err) {
          setError("name", { type: "manual", message: err });
        }
      }
    }
  }, [actionData, setError, navigate, reset]);

  const onSubmit = (data: TaxExemptFormData) => {
    const formData = new FormData();
    formData.append("action", "save");
    formData.append("data", JSON.stringify(data));
    if (action === "duplicate") formData.append("duplicate", "true");
    submit(formData, { method: "POST" });
  };

  const handleDiscard = () => {
    if (id === "new" || action === "duplicate") {
      setCheckDirty(false);
      reset();
      return navigate("/app/tax-exempt");
    }
    reset();
  };

  const handleActive = () => {
    const formData = new FormData();
    formData.append("action", "active");
    submit(formData, { method: "POST" });
  };

  const badge =
    id !== "new" && action !== "duplicate" ? (
      form.status ? (
        <Badge tone="success">Active</Badge>
      ) : (
        <Badge tone="warning">Deactivated</Badge>
      )
    ) : null;

  return (
    <Page
      title={form.name || "Tax exempt"}
      backAction={{
        content: "Tax exemption",
        onAction: async () => {
          if (shopify?.saveBar?.leaveConfirmation) {
            await shopify.saveBar.leaveConfirmation();
          }
          navigate("/app/tax-exempt");
        },
      }}
      titleMetadata={badge}
      secondaryActions={
        id !== "new" && action !== "duplicate" ? (
          <Button onClick={handleActive} loading={isSaving}>
            {form.status ? "Deactivate" : "Activate"}
          </Button>
        ) : undefined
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
                <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 12, xl: 12 }}>
                  <BlockStack gap="400">
                    <Card roundedAbove="xs">
                      <BlockStack gap="400">
                        <Text as="h2" variant="headingSm">
                          General
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          name="name"
                          control={methods.control}
                          rules={{ required: "Title is required" }}
                          render={({ field, fieldState }) => (
                            <TextField
                              label="Title"
                              placeholder="Enter title"
                              value={field.value}
                              onChange={field.onChange}
                              autoComplete="off"
                              error={fieldState.error?.message}
                            />
                          )}
                        />
                        <Controller
                          name="priority"
                          control={methods.control}
                          render={({ field, fieldState }) => (
                            <TextField
                              label="Priority"
                              type="number"
                              value={field.value?.toString() ?? "0"}
                              onChange={(value) => {
                                if (/^\d*$/.test(value)) {
                                  // Only allow digits
                                  field.onChange(Number(value));
                                }
                              }}
                              autoComplete="off"
                              helpText="0 for highest priority"
                              error={fieldState.error?.message}
                            />
                          )}
                        />
                      </BlockStack>
                    </Card>

                    {/* Decide how tax is charged */}
                    <Card roundedAbove="xs">
                      <BlockStack gap="400">
                        <Text as="h2" variant="headingSm">
                          Decide how tax is charged
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          control={methods.control}
                          name="config.addDiscountToExcludeTax"
                          render={({ field }) => (
                            <BlockStack gap="200">
                              <Checkbox
                                label="Add discount to exclude tax from prices"
                                checked={field.value ?? false}
                                onChange={field.onChange}
                              />
                              <Text as="p" variant="bodyMd" tone="subdued">
                                When enabled, tax-exempt customers will get the
                                included tax amount deducted from the product
                                price.
                              </Text>
                              {!infoHowItWorksDismissed && (
                                <Banner
                                  title="How does this option work?"
                                  tone="info"
                                  onDismiss={() =>
                                    setInfoHowItWorksDismissed(true)
                                  }
                                >
                                  <BlockStack gap="200">
                                    <Text as="p" variant="bodyMd">
                                      <strong>Conditions:</strong> If your
                                      customer has a valid VAT ID (tax-exempt)
                                      and your Shopify settings are: Product
                                      prices and shipping rates already include
                                      tax; The option &quot;Include or exclude
                                      tax based on your customer&apos;s
                                      country&quot; is disabled.
                                    </Text>
                                    <Text as="p" variant="bodyMd">
                                      <strong>Enabled</strong> → A discount is
                                      applied at checkout to remove the included
                                      tax.
                                    </Text>
                                    <Text as="p" variant="bodyMd">
                                      <strong>Disabled</strong> → They still pay
                                      the full tax-included price (e.g. $120
                                      incl. $20 VAT → still $120 instead of
                                      $100).
                                    </Text>
                                  </BlockStack>
                                </Banner>
                              )}
                            </BlockStack>
                          )}
                        />
                      </BlockStack>
                    </Card>

                    {/* Control available options for VAT ID number */}
                    <Card roundedAbove="xs">
                      <BlockStack gap="400">
                        <Text as="h2" variant="headingSm">
                          Control available options for VAT ID number
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          control={methods.control}
                          name="config.vatApis"
                          render={({ field }) => {
                            const selected = field.value ?? [];
                            const toggle = (api: string) => {
                              const next = selected.includes(api)
                                ? selected.filter((a) => a !== api)
                                : [...selected, api];
                              field.onChange(next);
                            };
                            return (
                              <BlockStack gap="100">
                                <Checkbox
                                  label="EU VAT API"
                                  checked={selected.includes("eu_vat")}
                                  onChange={() => toggle("eu_vat")}
                                />
                                <Checkbox
                                  label="UK VAT API"
                                  checked={selected.includes("uk_vat")}
                                  onChange={() => toggle("uk_vat")}
                                />
                                <Checkbox
                                  label="ABN VAT API"
                                  checked={selected.includes("abn_vat")}
                                  onChange={() => toggle("abn_vat")}
                                />
                                <Checkbox
                                  label="India GST API"
                                  checked={selected.includes("india_gst")}
                                  onChange={() => toggle("india_gst")}
                                />
                                {/* <Checkbox
                                  label="US EIN API"
                                  checked={selected.includes("us_ein")}
                                  onChange={() => toggle("us_ein")}
                                /> */}
                                <Banner tone="warning">
                                  At the moment, there may be some issues with
                                  Shopify&apos;s tax calculation. If you
                                  experience tax issues, please contact us for
                                  support.
                                </Banner>
                              </BlockStack>
                            );
                          }}
                        />
                      </BlockStack>
                    </Card>

                    {/* Select EU VAT for European Union countries - shown when EU VAT API is selected */}
                    {watch("config.vatApis")?.includes("eu_vat") && (
                      <Card roundedAbove="xs">
                        <BlockStack gap="400">
                          <Text as="h2" variant="headingSm">
                            Select EU VAT for European Union countries
                          </Text>
                          <Text as="p" variant="bodyMd" tone="subdued">
                            Customers from the selected countries must enter
                            their VAT number on the cart page for verification.
                          </Text>
                          <Bleed marginInline="400">
                            <Divider />
                          </Bleed>
                          <Controller
                            control={methods.control}
                            name="config.euCountries"
                            render={({ field }) => {
                              const selected = (field.value ?? []) as string[];
                              const allSelected =
                                selected.length === EU_VAT_COUNTRIES.length;
                              const toggleAll = () => {
                                field.onChange(
                                  allSelected
                                    ? []
                                    : EU_VAT_COUNTRIES.map((c) => c.code),
                                );
                              };
                              const toggle = (code: string) => {
                                const next = selected.includes(code)
                                  ? selected.filter((c) => c !== code)
                                  : [...selected, code];
                                field.onChange(next);
                              };
                              return (
                                <BlockStack gap="300">
                                  <Checkbox
                                    label="Check/Uncheck all"
                                    checked={allSelected}
                                    onChange={toggleAll}
                                  />
                                  <Grid
                                    columns={{ xs: 2, sm: 4, md: 4, lg: 4 }}
                                    gap={{
                                      xs: "300",
                                      sm: "300",
                                      md: "300",
                                      lg: "300",
                                      xl: "300",
                                    }}
                                  >
                                    {EU_VAT_COUNTRIES.map(({ code, name }) => (
                                      <Grid.Cell key={code}>
                                        <Checkbox
                                          label={`${code} - ${name}`}
                                          checked={selected.includes(code)}
                                          onChange={() => toggle(code)}
                                        />
                                      </Grid.Cell>
                                    ))}
                                  </Grid>
                                </BlockStack>
                              );
                            }}
                          />
                        </BlockStack>
                      </Card>
                    )}

                    {/* Apply to */}
                    <Card roundedAbove="xs">
                      <BlockStack gap="300">
                        <Text as="h2" variant="headingSm">
                          Apply to
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          control={methods.control}
                          name="applyCustomers.type"
                          render={({ field }) => (
                            <ChoiceList
                              title="Apply to"
                              titleHidden
                              choices={[
                                {
                                  label: "All customers",
                                  value: "all_customers",
                                },
                                {
                                  label: "Logged in customers",
                                  value: "logged_in_customers",
                                },
                                {
                                  label: "Customer tags",
                                  value: "customer_tags",
                                },
                                {
                                  label: "Specific customers",
                                  value: "specific_customers",
                                },
                                // {
                                //   label: "Specific customer segments",
                                //   value: "specific_customer_segments",
                                // },
                              ]}
                              selected={field.value}
                              onChange={(v) => {
                                field.onChange(v);
                                const selectedType = v[0];
                                if (selectedType === "specific_customers") {
                                  setValue(
                                    "applyCustomers.excludeEnabled",
                                    false,
                                  );
                                  setValue(
                                    "applyCustomers.excludeCustomers",
                                    [],
                                  );
                                }
                              }}
                            />
                          )}
                        />
                        {watch("applyCustomers.type")?.[0] !==
                          "specific_customers" && (
                          <Controller
                            control={methods.control}
                            name="applyCustomers.excludeEnabled"
                            render={({ field }) => (
                              <Checkbox
                                label="Exclude customers"
                                checked={field.value ?? false}
                                onChange={field.onChange}
                              />
                            )}
                          />
                        )}
                        {/* Specific customers (automate) - same pattern as order net terms */}
                        {watch("applyCustomers.type")?.[0] ===
                          "specific_customers" && (
                          <BlockStack gap="300">
                            <Text as="p" variant="bodyMd" fontWeight="semibold">
                              Specific customers (automate)
                            </Text>
                            <Controller
                              control={methods.control}
                              name="applyCustomers.customerValue"
                              render={({ field }) => (
                                <SelectSpecificCustomer
                                  isShowEmptyState={true}
                                  emptyStateHeading="You don't have any customers yet"
                                  emptyStateDescription="Use Search and Browse to add customers"
                                  selectedCustomers={(field.value ?? []).map(
                                    toNodeShape,
                                  )}
                                  onAddCustomers={(nodes) =>
                                    field.onChange(toStoredShape(nodes))
                                  }
                                  onDeleteCustomer={(customerId) =>
                                    field.onChange(
                                      (field.value ?? []).filter(
                                        (c: any) => c.id !== customerId,
                                      ),
                                    )
                                  }
                                />
                              )}
                            />
                          </BlockStack>
                        )}
                        {/* Exclude customers - same pattern as order net terms */}
                        {watch("applyCustomers.type")?.[0] !==
                          "specific_customers" &&
                          watch("applyCustomers.excludeEnabled") && (
                            <BlockStack gap="300">
                              <Controller
                                control={methods.control}
                                name="applyCustomers.excludeCustomers"
                                render={({ field }) => (
                                  <SelectSpecificCustomer
                                    isShowEmptyState={true}
                                    emptyStateHeading="You don't have any customers yet"
                                    emptyStateDescription="Use Search and Browse to add customers"
                                    selectedCustomers={(field.value ?? []).map(
                                      toNodeShape,
                                    )}
                                    onAddCustomers={(nodes) =>
                                      field.onChange(toStoredShape(nodes))
                                    }
                                    onDeleteCustomer={(customerId) =>
                                      field.onChange(
                                        (field.value ?? []).filter(
                                          (c: any) => c.id !== customerId,
                                        ),
                                      )
                                    }
                                  />
                                )}
                              />
                            </BlockStack>
                          )}
                        <Controller
                          control={methods.control}
                          name="applyCustomers.tagValue"
                          render={() =>
                            watch("applyCustomers.type")?.[0] ===
                            "customer_tags" ? (
                              <AutoCompleteCustomerTags name="applyCustomers.tagValue" />
                            ) : (
                              <></>
                            )
                          }
                        />
                      </BlockStack>
                    </Card>

                    {/* Auto add tag(s) - input + tag pills */}
                    <Card roundedAbove="xs">
                      <BlockStack gap="300">
                        <Text as="h2" variant="headingSm">
                          Auto add tag(s)
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          control={methods.control}
                          name="config.autoAddTags"
                          render={({ field }) => {
                            const tags = (field.value ?? []) as string[];
                            const addTag = (raw: string) => {
                              const t = raw.trim();
                              if (!t || tags.includes(t)) return;
                              field.onChange([...tags, t]);
                            };
                            const handleKeyDown = (
                              event: KeyboardEvent<HTMLInputElement>,
                            ) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                if (autoAddTagInput.trim()) {
                                  addTag(autoAddTagInput.trim());
                                  setAutoAddTagInput("");
                                }
                              }
                            };
                            return (
                              <BlockStack gap="200">
                                <div onKeyDown={handleKeyDown}>
                                  <TextField
                                    label="Apply tags to customers and orders"
                                    labelHidden={false}
                                    placeholder="Choose or create tags (type comma to add multiple)"
                                    value={autoAddTagInput}
                                    onChange={(value) => {
                                      if (value.includes(",")) {
                                        const parts = value
                                          .split(",")
                                          .map((s) => s.trim())
                                          .filter(Boolean);
                                        parts.forEach((t) => addTag(t));
                                        setAutoAddTagInput("");
                                      } else {
                                        setAutoAddTagInput(value);
                                      }
                                    }}
                                    onBlur={() => {
                                      if (autoAddTagInput.trim()) {
                                        addTag(autoAddTagInput.trim());
                                        setAutoAddTagInput("");
                                      }
                                    }}
                                    autoComplete="off"
                                  />
                                </div>
                                {tags.length > 0 && (
                                  <InlineStack gap="100" wrap>
                                    {tags.map((tag) => (
                                      <Tag
                                        key={tag}
                                        onRemove={() =>
                                          field.onChange(
                                            tags.filter((t) => t !== tag),
                                          )
                                        }
                                      >
                                        {tag}
                                      </Tag>
                                    ))}
                                  </InlineStack>
                                )}
                              </BlockStack>
                            );
                          }}
                        />
                      </BlockStack>
                    </Card>

                    {/* VAT exempt on Cart Page */}
                    <Card roundedAbove="xs">
                      <BlockStack gap="400">
                        <Text as="h2" variant="headingSm">
                          VAT exempt on Cart Page
                        </Text>
                        <Bleed marginInline="400">
                          <Divider />
                        </Bleed>
                        <Controller
                          control={methods.control}
                          name="config.vatExemptRequired"
                          render={({ field }) => (
                            <BlockStack gap="100">
                              <Checkbox
                                label="VAT exempt required"
                                checked={field.value ?? true}
                                onChange={field.onChange}
                              />
                              <Text as="p" variant="bodyMd" tone="subdued">
                                Tax ID validation box on the cart page is
                                required. If unchecked, customers can enter any
                                text and still proceed to checkout. However, if
                                it is checked, customers must enter a valid tax
                                ID number.
                              </Text>
                            </BlockStack>
                          )}
                        />
                        <Controller
                          control={methods.control}
                          name="config.autoExemptForValidVat"
                          render={({ field }) => (
                            <BlockStack gap="100">
                              <Checkbox
                                label="Auto exempt tax for valid VAT IDs"
                                checked={field.value ?? true}
                                onChange={field.onChange}
                              />
                              <Text as="p" variant="bodyMd" tone="subdued">
                                If this box is checked, customers with a valid
                                VAT ID will be automatically exempt from tax. If
                                not, the VAT ID will only be recorded in the
                                Order Details (found in the Shopify Admin →
                                Order section).
                              </Text>
                            </BlockStack>
                          )}
                        />
                      </BlockStack>
                    </Card>
                  </BlockStack>
                </Grid.Cell>
              </FormProvider>
            </Grid>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}
