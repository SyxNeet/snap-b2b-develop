import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node";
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
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Collapsible,
  Divider,
  EmptyState,
  Icon,
  InlineGrid,
  InlineStack,
  Page,
  Text,
  TextField,
  Thumbnail,
  Tooltip,
} from "@shopify/polaris";
import {
  AlertCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DeleteIcon,
  ImageIcon,
  PlusIcon,
} from "@shopify/polaris-icons";
import { useEffect } from "react";
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
} from "react-hook-form";
import { EmptyUnitPrice } from "~/components/UnitPrice/EmptyUnitPrice";
import { IndexTableProductVariantsUnitPrice } from "~/components/UnitPrice/IndexTableProductVariantsUnitPrice";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { authenticate } from "~/services/shopify.server";
import {
  createUnitPrice,
  getUnitPriceSettings,
} from "~/services/unit-price.server";

export interface FormValues {
  products: ProductUnitPrice[];
}

export interface ProductUnitPrice {
  id: string;
  title: string;
  imageUrl: string;
  unitOfMeasurement: string | null;
  numberOfUnits: number | null;
  isExpanded: boolean;
  variants: ProductVariantUnitPrice[];
}

interface ProductVariantUnitPrice {
  id: string;
  title: string;
  numberOfUnits: number | null;
  unitOfMeasurement: string | null;
  priceFormat: string;
}

export interface ShopifyProductResourcePicker {
  availablePublicationCount: number;
  createdAt: string;
  descriptionHtml: string;
  handle: string;
  hasOnlyDefaultVariant: boolean;
  id: string;
  images: Image[];
  options: Option[];
  productType: string;
  publishedAt: string;
  tags: any[];
  templateSuffix: any;
  title: string;
  totalInventory: number;
  totalVariants: number;
  tracksInventory: boolean;
  updatedAt: string;
  variants: Variant[];
  vendor: string;
  status: string;
}

export interface Image {
  id: string;
  altText?: string;
  originalSrc: string;
}

export interface Option {
  id: string;
  name: string;
  position: number;
  values: string[];
}

export interface Variant {
  availableForSale: boolean;
  barcode: string;
  compareAtPrice?: string;
  createdAt: string;
  displayName: string;
  fulfillmentService: FulfillmentService;
  id: string;
  image: Image2;
  inventoryItem: InventoryItem;
  inventoryManagement: string;
  inventoryPolicy: string;
  inventoryQuantity: number;
  position: number;
  price: string;
  product: Product;
  requiresShipping: boolean;
  selectedOptions: SelectedOption[];
  sku: string;
  taxable: boolean;
  title: string;
  updatedAt: string;
  weight: number;
  weightUnit: string;
}

export interface FulfillmentService {
  id: string;
  inventoryManagement: boolean;
  productBased: boolean;
  serviceName: string;
  type: string;
}

export interface Image2 {
  id: string;
  altText?: string;
  originalSrc: string;
}

export interface InventoryItem {
  __typename: string;
  id: string;
}

export interface Product {
  __typename: string;
  id: string;
}

export interface SelectedOption {
  __typename: string;
  value: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const result = await getUnitPriceSettings(session.shop);

  return json({
    dataList: result.success ? result.data : [],
    error: result.success ? null : result.error,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const actionType = formData.get("action");
  const data = formData.get("data");

  switch (actionType) {
    case "save": {
      try {
        const parsedData: FormValues = JSON.parse(data as string);
        const result = await createUnitPrice(session.shop, parsedData.products);
        const dataList = await getUnitPriceSettings(session.shop);

        await upsertAppMetafields({
          graphql: admin.graphql,
          key: "unit-price",
          type: "json",
          value: JSON.stringify(dataList.success ? dataList.data : []),
          namespace: "setting",
        });

        if (result.success) {
          return json({
            success: true,
            message: "Unit price settings saved successfully",
            dataList: dataList.success ? dataList.data : [],
          });
        } else {
          return json({ success: false, error: result.error }, { status: 400 });
        }
      } catch (error) {
        console.error("Error in save action:", error);
        return json(
          {
            success: false,
            error: "Failed to save unit price settings",
          },
          { status: 500 },
        );
      }
    }
    default:
      return json({ success: false, error: "Invalid action" }, { status: 400 });
  }
};
export const meta: MetaFunction = () => {
  return [{ title: "Unit-price" }];
};
// Helper function to transform dataList to FormValues format
const transformDataToFormValues = (dataList: any[]): ProductUnitPrice[] => {
  return dataList.map((item: any) => ({
    id: item.id,
    title: item.title,
    imageUrl: item.imageUrl || "",
    numberOfUnits: Number(item.numberOfUnits) || null,
    unitOfMeasurement: item.unitOfMeasurement || null,
    isExpanded: true, // Default to collapsed
    variants:
      item.variants?.map((variant: any) => ({
        id: variant.id,
        title: variant.title,
        numberOfUnits: Number(variant.numberOfUnits) || null,
        unitOfMeasurement: variant.unitOfMeasurement || null,
        priceFormat:
          variant.priceFormat ||
          "{{price_per_unit}} per {{unit_of_measurement}}",
      })) || [],
  }));
};

export default function UnitPrice() {
  const navigate = useNavigate();
  const { dataList } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  const submit = useSubmit();
  const navigation = useNavigation();
  const isSaving = navigation.state !== "idle";

  const methods = useForm<FormValues>({
    defaultValues: {
      products: transformDataToFormValues(dataList),
    },
  });

  const {
    formState,
    control,
    setValue,
    watch,
    getValues,
    handleSubmit,
    reset,
  } = methods;

  const {
    fields: productFields,
    prepend,
    remove,
  } = useFieldArray({
    control,
    name: "products",
  });
  const products = watch("products");

  const onSubmit = (data: FormValues) => {
    try {
      const formData = new FormData();
      formData.append("action", "save");
      formData.append("data", JSON.stringify(data));
      submit(formData, {
        method: "post",
      });
    } catch (error) {
      shopify.toast.show("Save failed", { isError: true });
    }
  };

  const handleDiscard = () => {
    if (dataList && dataList.length > 0) {
      // Reset to original loaded data
      const transformedProducts = transformDataToFormValues(dataList);
      reset({
        products: transformedProducts,
      });
    } else {
      // If no existing data, reset to empty
      reset({
        products: [],
      });
    }
  };

  const handleAddProduct = async () => {
    const selectedResource = await shopify.resourcePicker({
      type: "product",
      action: "select",
      multiple: true,
      filter: {
        hidden: true,
        variants: false,
        draft: false,
        archived: false,
      },
      selectionIds: products.map((item) => ({
        id: item.id,
      })),
    });

    if (selectedResource) {
      (selectedResource as unknown as ShopifyProductResourcePicker[]).forEach(
        (item) => {
          // Check if product already exists in the current products list
          const existingProduct = products.find(
            (product) => product.id === item.id,
          );

          // Only add the product if it doesn't already exist
          if (!existingProduct) {
            prepend({
              id: item.id,
              title: item.title,
              imageUrl: item.images[0]?.originalSrc ?? "",
              numberOfUnits: null,
              unitOfMeasurement: null,
              variants: item.variants.map((variant) => {
                return {
                  id: variant.id,
                  title: variant.title,
                  numberOfUnits: null,
                  unitOfMeasurement: null,
                  priceFormat: `{{price_per_unit}} per {{unit_of_measurement}}`,
                };
              }),
              isExpanded: true,
            });
          }
        },
      );
    }
  };

  const handleSyncToVariants = (
    productIndex: number,
    fieldName: "numberOfUnits" | "unitOfMeasurement",
    value: string,
  ) => {
    const variants = getValues(`products.${productIndex}.variants`);
    variants.forEach((_: any, variantIndex: number) => {
      setValue(
        `products.${productIndex}.variants.${variantIndex}.${fieldName}`,
        value,
        { shouldDirty: true },
      );
    });
  };

  useEffect(() => {
    if (actionData) {
      if (actionData.success && "dataList" in actionData) {
        const transformedProducts = transformDataToFormValues(
          actionData.dataList,
        );
        reset({
          products: transformedProducts,
        });

        shopify.toast.show("Save successfully");
      } else {
        shopify.toast.show("Save failed", { isError: true });
      }
    }
  }, [actionData]);

  return (
    <Page
      title="Custom unit price"
      primaryAction={
        <Button
          icon={PlusIcon}
          variant="primary"
          onClick={handleAddProduct}
          accessibilityLabel="Add product"
        >
          Add product
        </Button>
      }
      secondaryActions={
        products.length > 1
          ? [
              {
                content: "Delete",
                icon: DeleteIcon,
                destructive: true,
                onAction: () => {
                  setValue("products", [], {
                    shouldDirty: true,
                  });
                },
              },
            ]
          : []
      }
      backAction={{
        content: "Management",
        onAction: async () => {
          await shopify.saveBar.leaveConfirmation();
          navigate("/app/price/manage");
        },
      }}
    >
      {products.length < 1 && dataList.length < 1 ? (
        <EmptyUnitPrice
          handleAddProduct={handleAddProduct}
          isDirty={formState.isDirty}
          handleSubmit={handleSubmit}
          handleDiscard={handleDiscard}
          onSubmit={onSubmit}
        />
      ) : (
        <Box paddingBlockEnd="400">
          <SaveBar open={formState.isDirty} id="my-save-bar">
            <button
              variant="primary"
              onClick={handleSubmit(onSubmit)}
              loading={isSaving ? "true" : undefined}
            >
              Save
            </button>
            <button onClick={handleDiscard}>Discard</button>
          </SaveBar>
          <FormProvider {...methods}>
            <Card roundedAbove="xs" padding="400">
              <BlockStack gap="400">
                <Text as="h2" variant="headingSm">
                  Settings
                </Text>

                <Bleed marginInline="400">
                  <Divider />
                </Bleed>

                {productFields.length < 1 ? (
                  <EmptyState
                    heading="No products added"
                    action={{
                      content: "Add product",
                      onAction: handleAddProduct,
                    }}
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>Add your product(s) to start creating unit price</p>
                  </EmptyState>
                ) : (
                  productFields.map((item, index) => (
                    <Card roundedAbove="xs" key={item.id}>
                      <InlineStack
                        gap="400"
                        align="space-between"
                        blockAlign="start"
                        wrap={false}
                      >
                        <InlineGrid
                          columns={{
                            xs: "1fr",
                            md: "215px 1fr",
                          }}
                          gap="300"
                        >
                          <InlineStack
                            gap="300"
                            align="start"
                            blockAlign="center"
                            wrap={false}
                          >
                            <Box width="40px" minHeight="40px">
                              <Thumbnail
                                size="small"
                                source={item.imageUrl || ImageIcon}
                                alt="Product Image"
                              />
                            </Box>

                            <Text as="h2" variant="bodyMd" fontWeight="medium">
                              {item.title}
                            </Text>
                          </InlineStack>

                          <InlineStack gap="300" align="start">
                            <Controller
                              name={`products.${index}.numberOfUnits`}
                              control={control}
                              rules={{
                                required: "This field is required",
                                validate: (val) =>
                                  !isNaN(Number(val))
                                    ? true
                                    : "Must be a number",
                              }}
                              render={({ field, fieldState }) => {
                                return (
                                  <Box width="150px">
                                    <TextField
                                      label={
                                        <InlineStack gap="100">
                                          <Text as="p">Number of Units</Text>
                                          <Tooltip
                                            content="Value for all variants"
                                            preferredPosition="above"
                                            activatorWrapper="span"
                                          >
                                            <Icon
                                              source={AlertCircleIcon}
                                              tone="base"
                                            />
                                          </Tooltip>
                                        </InlineStack>
                                      }
                                      value={field.value?.toString()}
                                      autoComplete="off"
                                      placeholder="e.g.10"
                                      error={fieldState.error?.message}
                                      onChange={(value) => {
                                        if (isNaN(Number(value))) {
                                          return;
                                        }
                                        field.onChange(value);
                                        handleSyncToVariants(
                                          index,
                                          "numberOfUnits",
                                          value,
                                        );
                                      }}
                                    />
                                  </Box>
                                );
                              }}
                            />

                            <Controller
                              name={`products.${index}.unitOfMeasurement`}
                              control={control}
                              rules={{
                                required: "This field is required",
                                validate: (val) =>
                                  !isNaN(Number(val))
                                    ? "Must be a string"
                                    : true,
                              }}
                              render={({ field, fieldState }) => {
                                return (
                                  <Box width="150px">
                                    <TextField
                                      label={
                                        <InlineStack gap="0">
                                          <Text as="p">
                                            Unit of Measurement
                                          </Text>
                                          <Tooltip
                                            content="Value for all variants"
                                            preferredPosition="above"
                                            activatorWrapper="span"
                                          >
                                            <Icon
                                              source={AlertCircleIcon}
                                              tone="base"
                                            />
                                          </Tooltip>
                                        </InlineStack>
                                      }
                                      value={field.value ?? ""}
                                      error={fieldState.error?.message}
                                      placeholder="e.g. kg"
                                      autoComplete="off"
                                      onChange={(value) => {
                                        field.onChange(value);
                                        handleSyncToVariants(
                                          index,
                                          "unitOfMeasurement",
                                          value,
                                        );
                                      }}
                                    />
                                  </Box>
                                );
                              }}
                            />
                          </InlineStack>
                        </InlineGrid>
                        <InlineStack
                          gap="150"
                          align="end"
                          blockAlign="center"
                          wrap={false}
                        >
                          <Button
                            variant="plain"
                            icon={DeleteIcon}
                            accessibilityLabel="Delete product"
                            tone="critical"
                            onClick={() => remove(index)}
                          />
                          <Controller
                            name={`products.${index}.isExpanded`}
                            control={control}
                            render={({ field }) => {
                              return (
                                <Button
                                  variant="tertiary"
                                  icon={
                                    field.value
                                      ? ChevronUpIcon
                                      : ChevronDownIcon
                                  }
                                  onClick={() => {
                                    setValue(
                                      `products.${index}.isExpanded`,
                                      !field.value,
                                      {
                                        shouldDirty: false,
                                      },
                                    );
                                  }}
                                />
                              );
                            }}
                          />
                        </InlineStack>
                      </InlineStack>

                      <Controller
                        name={`products.${index}.isExpanded`}
                        control={control}
                        render={({ field }) => {
                          return (
                            <Collapsible
                              open={field.value}
                              id={`collapse-product-${item.id}`}
                              transition={{
                                duration: "500ms",
                                timingFunction: "ease-in-out",
                              }}
                              expandOnPrint
                            >
                              <Box paddingBlockStart="400">
                                <IndexTableProductVariantsUnitPrice
                                  key={item.id}
                                  product={item}
                                  productIndex={index}
                                />
                              </Box>
                            </Collapsible>
                          );
                        }}
                      />
                    </Card>
                  ))
                )}
              </BlockStack>
            </Card>
          </FormProvider>
        </Box>
      )}
    </Page>
  );
}
