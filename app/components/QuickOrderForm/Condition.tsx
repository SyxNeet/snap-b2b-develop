import {
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Divider,
  Icon,
  InlineError,
  InlineGrid,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import type { Field } from "@shopify/react-form";
import { getCurrencySymbol } from "~/utils/helper";
import type { QuickOrderForm } from "~/utils/interfaces/quick-order-form";
import { FloatTextField } from "../common/FloatTextField";
import { SearchIcon } from "@shopify/polaris-icons";
import { useMemo, useState } from "react";
import { SelectCustomerConditionModal } from "./components/condition/SelectCustomerConditionModal";
import {
  ProductTable,
  type ProductTableProduct,
} from "./components/condition/ProductTable";

interface Props {
  selectedProductType: Field<QuickOrderForm["applyProductType"]>;
  selectPricingRule: Field<QuickOrderForm["selectPricingRule"]>;
  products: Field<QuickOrderForm["applyProductValue"]>;
  selectedProductCustom: Field<QuickOrderForm["selectedProductCustom"]>;
  isSetQuantityLimit: Field<QuickOrderForm["isSetQuantityLimit"]>;
  setQuantityLimit: Field<QuickOrderForm["setQuantityLimit"]>;
  minQuantity: Field<QuickOrderForm["minQuantity"]>;
  maxQuantity: Field<QuickOrderForm["maxQuantity"]>;
  quantityIncrement: Field<QuickOrderForm["quantityIncrement"]>;
  minValidationMessage: Field<QuickOrderForm["minValidationMessage"]>;
  maxValidationMessage: Field<QuickOrderForm["maxValidationMessage"]>;
  isSetOrderValueLimit: Field<QuickOrderForm["isSetOrderValueLimit"]>;
  maxOrderValue: Field<QuickOrderForm["maxOrderValue"]>;
  minOrderValue: Field<QuickOrderForm["minOrderValue"]>;
  maxOrderValueValidationMessage: Field<
    QuickOrderForm["maxOrderValueValidationMessage"]
  >;
  minOrderValueValidationMessage: Field<
    QuickOrderForm["minOrderValueValidationMessage"]
  >;
  currencyCode: string;
}

const Condition = (props: Props) => {
  const [showModalCustomerCondition, setShowModalCustomerCondition] =
    useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [campaignProducts, setCampaignProducts] = useState<
    QuickOrderForm["applyProductValue"]
  >([]);
  const [isLoadingCampaignProducts, setIsLoadingCampaignProducts] =
    useState(false);

  const pickProductsFromResourcePicker = async (quantityIncrement: number) => {
    const selected = await shopify.resourcePicker({
      type: "product",
      multiple: true,
      filter: {
        variants: false,
        draft: false,
        archived: false,
      },
    });

    if (!selected) return;

    const existing = props.selectedProductCustom.value || [];
    const existingIds = new Set(existing.map((p) => p.id));
    const newProducts = selected
      .filter((item: { id: string }) => !existingIds.has(item.id))
      .map(
        (item: {
          id: string;
          title: string;
          images?: { originalSrc?: string }[];
        }) => ({
          id: item.id,
          title: item.title,
          image: item.images?.[0]?.originalSrc ?? "",
          increment: quantityIncrement,
          minQuantity: props.isSetQuantityLimit.value
            ? (props.minQuantity.value ?? 1)
            : 1,
          maxQuantity: props.isSetQuantityLimit.value
            ? (props.maxQuantity.value ?? 0)
            : 0,
        }),
      );
    props.selectedProductCustom.onChange([...existing, ...newProducts]);
  };

  const handleOpenModal = async (
    { type }: { type: QuickOrderForm["applyProductType"] },
    quantityIncrement: number,
  ) => {
    if (type === "ALL_PRODUCTS") {
      await pickProductsFromResourcePicker(quantityIncrement);
      return;
    }

    if (type === "ONLY_B2B_PRICING") {
      const campaignIds = (props.selectPricingRule.value || [])
        .map((rule: any) => Number(rule?.id))
        .filter((id) => Number.isFinite(id));

      setShowModalCustomerCondition(true);
      setCampaignProducts([]);

      if (campaignIds.length === 0) {
        return;
      }

      setIsLoadingCampaignProducts(true);
      try {
        const params = new URLSearchParams();
        campaignIds.forEach((id) => params.append("campaignId", String(id)));

        const response = await fetch(
          `/api/getQofCampaignProducts?${params.toString()}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to load campaign products: ${response.status}`,
          );
        }

        const data = (await response.json()) as {
          products?: QuickOrderForm["applyProductValue"];
        };

        setCampaignProducts(Array.isArray(data?.products) ? data.products : []);
      } catch (error) {
        console.error("Failed to fetch QOF campaign products", error);
        shopify.toast.show("Unable to load products from selected campaigns", {
          isError: true,
        });
      } finally {
        setIsLoadingCampaignProducts(false);
      }
      return;
    }

    setShowModalCustomerCondition((prev) => !prev);
  };
  const isShowProductRule = useMemo(() => {
    const isOnlyB2bWithCampaigns =
      props.selectedProductType.value === "ONLY_B2B_PRICING" &&
      props.selectPricingRule.value.length > 0;
    const isSpecificProducts =
      props.selectedProductType.value == "SPECIFIC_PRODUCTS" &&
      props.products.value.length > 0;
    const isSpecificCollections =
      props.selectedProductType.value == "SPECIFIC_COLLECTIONS" &&
      props.products.value.length > 0;
    return (
      props.selectedProductType.value == "ALL_PRODUCTS" ||
      isOnlyB2bWithCampaigns ||
      isSpecificProducts ||
      isSpecificCollections
    );
  }, [
    props.selectedProductType.value,
    props.products.value,
    props.selectPricingRule.value,
  ]);

  const isOnlyB2bPricing =
    props.selectedProductType.value === "ONLY_B2B_PRICING";

  const customQuantityErrorMessage = useMemo(() => {
    const customProducts = (props.selectedProductCustom.value ||
      []) as ProductTableProduct[];

    const hasInvalidProduct = customProducts.some((product) => {
      const minQ = Number(product.minQuantity ?? 0);
      const maxQ = Number(product.maxQuantity ?? 0);
      if (maxQ === 0) return false;
      if (minQ <= 0) return false;
      return maxQ <= minQ;
    });

    if (!hasInvalidProduct) return null;

    return `"Max quantity" must be greater than "Min quantity"`;
  }, [props.selectedProductCustom.value]);
  return (
    <BlockStack>
      <InlineGrid columns={{ xs: "1fr", md: "1.5fr 5fr" }} gap="400">
        <Box
          as="section"
          paddingInlineStart={{ xs: "400", sm: "0" }}
          paddingInlineEnd={{ xs: "400", sm: "0" }}
        >
          <BlockStack gap="100">
            <Text as="h2" variant="headingMd">
              Condition
            </Text>
            <Text as="p" variant="bodyMd" tone="subdued">
              Set up condition rule for Quick order form.
            </Text>
          </BlockStack>
        </Box>
        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <TextField
              label="Quantity increment"
              helpText="This number is how much the quantity changes each time you adjust it"
              type="number"
              value={props.quantityIncrement.value.toString()}
              onChange={(value) =>
                props.quantityIncrement.onChange(parseInt(value))
              }
              min={1}
              onBlur={() => {
                if (isNaN(props.quantityIncrement.value)) {
                  props.quantityIncrement.onChange(1);
                }
              }}
              autoComplete="off"
            />

            <BlockStack gap="200">
              <Checkbox
                label="Set quantity limit"
                checked={props.isSetQuantityLimit.value}
                onChange={props.isSetQuantityLimit.onChange}
              />

              {props.isSetQuantityLimit.value && (
                <BlockStack gap="400">
                  <Box width="fit-content">
                    <Select
                      label="Set quantity limit"
                      helpText={
                        props.setQuantityLimit.value === "by_product"
                          ? "Quantity limit will be calculated by total variant of a product"
                          : "Quantity limit will be calculated by each variant of a product separately"
                      }
                      options={[
                        { label: "By product", value: "by_product" },
                        {
                          label: "By product variants",
                          value: "by_product_variants",
                        },
                      ]}
                      onChange={(
                        selected: QuickOrderForm["setQuantityLimit"],
                      ) => props.setQuantityLimit.onChange(selected)}
                      value={props.setQuantityLimit.value}
                    />
                  </Box>

                  <InlineGrid columns={{ xs: "1fr", md: "1fr 1fr" }} gap="400">
                    <TextField
                      label="Min quantity"
                      type="number"
                      min={1}
                      value={props.minQuantity.value.toString()}
                      onChange={(value) => {
                        const quantity = parseInt(value);
                        props.minQuantity.onChange(quantity);
                      }}
                      onBlur={() => {
                        if (
                          isNaN(props.minQuantity.value) ||
                          props.minQuantity.value < 1
                        ) {
                          props.minQuantity.onChange(1);
                        }
                      }}
                      autoComplete="off"
                      error={props.minQuantity.error}
                    />

                    <TextField
                      label="Max quantity (0 = unlimited)"
                      type="number"
                      value={props.maxQuantity.value.toString()}
                      onChange={(value) => {
                        const quantity = parseInt(value);
                        props.maxQuantity.onChange(quantity);
                      }}
                      onBlur={() => {
                        if (isNaN(props.maxQuantity.value)) {
                          props.maxQuantity.onChange(0);
                        }
                      }}
                      min={0}
                      autoComplete="off"
                      error={props.maxQuantity.error}
                    />
                  </InlineGrid>

                  <TextField
                    prefix={<p>Min:</p>}
                    label="Validation message"
                    type="text"
                    value={props.minValidationMessage.value}
                    onChange={props.minValidationMessage.onChange}
                    autoComplete="off"
                    error={props.minValidationMessage.error}
                    disabled
                  />

                  <TextField
                    prefix={<p>Max:</p>}
                    label=""
                    type="text"
                    value={props.maxValidationMessage.value}
                    onChange={props.maxValidationMessage.onChange}
                    autoComplete="off"
                    error={props.maxValidationMessage.error}
                    disabled
                  />
                </BlockStack>
              )}

              <Checkbox
                label="Set total order value limit"
                checked={props.isSetOrderValueLimit.value}
                onChange={props.isSetOrderValueLimit.onChange}
              />

              {props.isSetOrderValueLimit.value && (
                <BlockStack gap="400">
                  <InlineGrid columns={{ xs: "1fr", md: "1fr 1fr" }} gap="400">
                    <FloatTextField
                      label="Min amount"
                      type="number"
                      min={1}
                      value={props.minOrderValue.value}
                      onChange={props.minOrderValue.onChange}
                      autoComplete="off"
                      prefix={getCurrencySymbol(props.currencyCode)}
                    />

                    <FloatTextField
                      label="Max amount (0=unlimited)"
                      type="number"
                      value={props.maxOrderValue.value}
                      onChange={props.maxOrderValue.onChange}
                      min={0}
                      autoComplete="off"
                      error={props.maxOrderValue.error}
                      prefix={getCurrencySymbol(props.currencyCode)}
                    />
                  </InlineGrid>

                  <TextField
                    prefix={<p>Min:</p>}
                    label="Validation message"
                    type="text"
                    value={props.minOrderValueValidationMessage.value}
                    onChange={props.minOrderValueValidationMessage.onChange}
                    autoComplete="off"
                    error={""}
                    placeholder="You need to spend at least {min_amount}"
                    disabled
                  />

                  <TextField
                    prefix={<p>Max:</p>}
                    label=""
                    type="text"
                    value={props.maxOrderValueValidationMessage.value}
                    onChange={props.maxOrderValueValidationMessage.onChange}
                    autoComplete="off"
                    error={""}
                    placeholder="You can only spend up to {max_amount} "
                    disabled
                  />
                </BlockStack>
              )}
            </BlockStack>
          </BlockStack>

          {isShowProductRule && (
            <>
              <Box paddingBlock="400">
                <Divider />
              </Box>
              <BlockStack>
                <InlineGrid alignItems="end" columns={"3.45fr 78px"} gap="400">
                  <TextField
                    prefix={<Icon source={SearchIcon} tone="base" />}
                    label={
                      isOnlyB2bPricing
                        ? "Custom quantity rules for B2B products"
                        : "Custom rules for specific products/collections"
                    }
                    type="search"
                    placeholder="Search for a product"
                    value={searchQuery}
                    onChange={setSearchQuery}
                    autoComplete="off"
                    clearButton
                    onClearButtonClick={() => setSearchQuery("")}
                  />
                  <Button
                    variant="secondary"
                    size="large"
                    onClick={() =>
                      handleOpenModal(
                        { type: props.selectedProductType.value },
                        props.quantityIncrement.value,
                      )
                    }
                  >
                    Browse
                  </Button>
                </InlineGrid>
                {props.selectedProductCustom.value.length > 0 && (
                  <Box paddingBlock="400">
                    <ProductTable
                      currencyCode={props.currencyCode}
                      products={
                        props.selectedProductCustom
                          .value as ProductTableProduct[]
                      }
                      searchQuery={searchQuery}
                      onProductsChange={(updatedProducts) =>
                        props.selectedProductCustom.onChange(
                          updatedProducts.map((p) => ({
                            ...p,
                            image: p.image ?? "",
                          })),
                        )
                      }
                    />
                  </Box>
                )}
                {customQuantityErrorMessage && (
                  <InlineError
                    fieldID="custom-product-quantity-limit"
                    message={customQuantityErrorMessage}
                  />
                )}
              </BlockStack>
            </>
          )}
        </Card>
      </InlineGrid>
      {showModalCustomerCondition && (
        <SelectCustomerConditionModal
          selectedProductType={props.selectedProductType.value}
          products={
            props.selectedProductType.value === "ONLY_B2B_PRICING"
              ? campaignProducts
              : props.products.value
          }
          initialSelectedProducts={props.selectedProductCustom.value}
          showModalCustomerCondition={showModalCustomerCondition}
          setShowModalCustomerCondition={setShowModalCustomerCondition}
          onDone={(selected) =>
            props.selectedProductCustom.onChange(
              selected as QuickOrderForm["selectedProductCustom"],
            )
          }
          productQuantityIncrement={props.quantityIncrement.value}
          productMinQuantity={props.minQuantity.value}
          productMaxQuantity={props.maxQuantity.value}
          isSetQuantityLimit={props.isSetQuantityLimit.value}
          isLoading={isLoadingCampaignProducts}
        />
      )}
    </BlockStack>
  );
};

export default Condition;
