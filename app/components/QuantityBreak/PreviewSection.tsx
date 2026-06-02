import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  InlineStack,
  Text,
  Thumbnail,
  Badge,
} from "@shopify/polaris";
import { DesktopIcon, TabletIcon } from "@shopify/polaris-icons";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { QuantityBreakFormValues } from "~/domains/quantity-break/types";
import { formatMoney } from "~/utils/helper";
import { CartIcon } from "./CartIcon";

interface DiscountRange {
  quantityFrom: string;
  quantityTo?: string;
  discountType: "percentage" | "fixed";
  value: string;
}

export default function PreviewSection() {
  const loaderData = useLoaderData<any>();
  const { control, watch } = useFormContext<QuantityBreakFormValues>();
  const productTarget = watch("productTarget");
  const specificProducts = watch("specificProducts");
  const specificCollections = watch("specificCollections");
  const formValues = useWatch({ control }) as QuantityBreakFormValues;
  const [previewingProduct, setPreviewingProduct] = useState<any>(null);
  const [previewDevice, setPreviewDevice] = useState<string>("desktop");

  const columns = getTableColumns(
    formValues?.tableStyle || "full-range-discounts",
    !!formValues?.isSetQuantityTo,
    !!formValues?.showAddToCart,
  );
  const is4Columns = columns.length === 4;

  useEffect(() => {
    if (!is4Columns) {
      setPreviewDevice("desktop");
    }
  }, [is4Columns]);

  // Calculate unit price after applying discount based on discount type and value
  function calculateUnitPrice(basePrice: number, range: DiscountRange) {
    const discountValue = parseFloat(range.value || "0");
    if (Number.isNaN(basePrice) || Number.isNaN(discountValue))
      return basePrice;

    const discountAmount =
      range.discountType === "percentage"
        ? basePrice * (discountValue / 100)
        : discountValue;

    const unitPrice = Math.max(0, basePrice - discountAmount);
    return unitPrice;
  }

  // Get table columns based on table style, quantityTo, and Add to Cart checkbox
  function getTableColumns(
    tableStyle: string,
    isSetQuantityTo: boolean,
    showAddToCart: boolean,
  ) {
    const columns: string[] = [];

    switch (tableStyle) {
      case "full-range-discounts":
        columns.push("Quantity range", "Unit price");
        break;
      case "full-range-discount-prices":
        columns.push("Quantity range", "Discount");
        break;
      case "from-discounts":
        columns.push("Quantity range", "Unit price");
        break;
      case "from-discount-prices":
        columns.push("Quantity range", "Discount");
        break;
      case "from-discounts-discounted-prices":
        columns.push("Quantity range", "Unit price", "Discount");
        break;
      case "full-range-discounts-discount-prices":
        columns.push("Quantity range", "Unit price", "Discount");
        break;
      default:
        columns.push("Quantity range", "Discount", "Unit price");
    }
    // When not setting quantityTo, display "From" instead of "Quantity range"
    // if (!isSetQuantityTo) {
    //   return columns.map((c) => (c === "Quantity range" ? "From" : c));
    // }
    if (showAddToCart) {
      columns.push("");
    }

    return columns;
  }

  // Get table row data based on table style and Add to Cart checkbox
  function getTableRowData(
    range: DiscountRange,
    basePrice: number,
    tableStyle: string,
    isSetQuantityTo: boolean,
    showAddToCart: boolean,
  ): React.ReactNode[] {
    const unitPrice = calculateUnitPrice(basePrice, range);
    const discountText =
      range.discountType === "percentage"
        ? `${range.value}%`
        : formatMoney(
            parseFloat(range.value || "0"),
            loaderData.graphqlData.shop.currencyFormats.moneyFormat,
          );
    const unitPriceText =
      unitPrice === null
        ? "$--"
        : formatMoney(
            unitPrice,
            loaderData.graphqlData.shop.currencyFormats.moneyFormat,
          );

    const data: React.ReactNode[] = [];

    switch (tableStyle) {
      case "full-range-discounts":
        data.push(
          isSetQuantityTo
            ? `${range.quantityFrom}-${range.quantityTo}`
            : `${range.quantityFrom}+`,
          unitPriceText,
        );
        break;
      case "full-range-discount-prices":
        data.push(
          isSetQuantityTo
            ? `${range.quantityFrom}-${range.quantityTo}`
            : `${range.quantityFrom}+`,
          discountText,
        );
        break;
      case "from-discounts":
        data.push(`${range.quantityFrom}+`, unitPriceText);
        break;
      case "from-discount-prices":
        data.push(`${range.quantityFrom}+`, discountText);
        break;
      case "from-discounts-discounted-prices":
        data.push(`${range.quantityFrom}+`, unitPriceText, discountText);
        break;
      case "full-range-discounts-discount-prices":
        data.push(
          isSetQuantityTo
            ? `${range.quantityFrom}-${range.quantityTo}`
            : `${range.quantityFrom}+`,
          unitPriceText,
          discountText,
        );
        break;
      default:
        data.push(
          isSetQuantityTo
            ? `${range.quantityFrom}-${range.quantityTo}`
            : `${range.quantityFrom}+`,
          discountText,
          unitPriceText,
        );
    }

    if (showAddToCart) {
      data.push(<CartIcon />); // Placeholder for Add to Cart in storefront
    }

    return data;
  }

  async function handleClickPreviewProduct() {
    const product = await shopify.resourcePicker({
      type: "product",
      multiple: false,
      filter: {
        variants: true,
        hidden: false,
        draft: false,
        archived: false,
      },
    });

    if (product) {
      setPreviewingProduct(product[0]);
    }
  }

  // Logic display preview product, cực kì khù khoằm, mệt vkl
  useEffect(() => {
    async function fetchPreviewProduct() {
      function setProductData(productData: any) {
        setPreviewingProduct({
          title: productData.product.title,
          images: [
            {
              originalSrc: productData.product.featuredMedia.preview.image.url,
            },
          ],
          variants: [
            {
              title: productData.product.variants.nodes[0].title,
              price: productData.product.variants.nodes[0].price,
              compareAtPrice:
                productData.product.variants.nodes[0].compareAtPrice,
            },
          ],
        });
      }

      if (productTarget === "all-products") {
        const product = await fetch(`/api/admin/get-preview-product`, {
          method: "POST",
          body: JSON.stringify({
            applyTo: productTarget,
          }),
        });
        const productData = await product.json();
        setProductData(productData);
      } else if (productTarget === "specific-products") {
        if (specificProducts.length > 0) {
          const product = await fetch(`/api/admin/get-preview-product`, {
            method: "POST",
            body: JSON.stringify({
              applyTo: productTarget,
              specificProducts: specificProducts,
            }),
          });
          const productData = await product.json();
          setProductData(productData);
        }
      } else if (productTarget === "specific-collections") {
        if (specificCollections.length > 0) {
          const product = await fetch(`/api/admin/get-preview-product`, {
            method: "POST",
            body: JSON.stringify({
              applyTo: productTarget,
              specificCollections: specificCollections,
            }),
          });
          const productData = await product.json();
          setProductData(productData);
        }
      }
    }

    fetchPreviewProduct();
  }, [productTarget, specificProducts.length, specificCollections.length]);

  return (
    <BlockStack gap="400">
      <Card>
        <BlockStack gap="400">
          <BlockStack gap="400">
            <Text variant="headingMd" as="h3">
              Preview
            </Text>
            <Button
              variant="secondary"
              fullWidth
              onClick={handleClickPreviewProduct}
            >
              Preview product
            </Button>
          </BlockStack>

          {previewingProduct && (
            <>
              <InlineStack align="space-between" blockAlign="center">
                <Text variant="headingMd" as="h3">
                  Pricing table
                </Text>
                {is4Columns && (
                  <ButtonGroup variant="segmented">
                    <Button
                      pressed={previewDevice === "desktop"}
                      onClick={() => setPreviewDevice("desktop")}
                      icon={DesktopIcon}
                    />
                    <Button
                      pressed={previewDevice === "ipad"}
                      onClick={() => setPreviewDevice("ipad")}
                      icon={TabletIcon}
                    />
                  </ButtonGroup>
                )}
              </InlineStack>
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <Thumbnail
                  source={previewingProduct.images?.[0]?.originalSrc}
                  alt="Soft armchair"
                />
                <div style={{ flex: 1 }}>
                  <Text variant="bodyMd" as="p" fontWeight="medium">
                    {previewingProduct.title}
                  </Text>

                  <div
                    style={{
                      visibility:
                        previewingProduct.variants?.[0]?.title ===
                        "Default Title"
                          ? "hidden"
                          : "visible",
                    }}
                  >
                    <Text variant="bodyMd" as="p" tone="subdued">
                      {previewingProduct.variants?.[0]?.title}
                    </Text>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <InlineStack gap="200" blockAlign="center">
                      {previewingProduct.variants?.[0]?.compareAtPrice && (
                        <Text
                          variant="bodyMd"
                          as="span"
                          tone="subdued"
                          textDecorationLine="line-through"
                        >
                          {formatMoney(
                            +previewingProduct.variants?.[0]?.compareAtPrice,
                            loaderData.graphqlData.shop.currencyFormats
                              .moneyFormat,
                          )}
                        </Text>
                      )}

                      <Text variant="bodyMd" as="span" fontWeight="bold">
                        {formatMoney(
                          +previewingProduct.variants?.[0]?.price,
                          loaderData.graphqlData.shop.currencyFormats
                            .moneyFormat,
                        )}
                      </Text>
                    </InlineStack>
                  </div>
                </div>
              </div>
              <div
                style={{
                  border:
                    formValues?.borderWidth && formValues.borderWidth > 0
                      ? `${formValues.borderWidth}px ${formValues?.borderStyle || "solid"} ${formValues?.borderColor || "#E1E3E5"}`
                      : "none",
                  borderRadius: `${formValues?.borderRadius || 0}px`,
                  overflow: "hidden",
                  background: formValues?.tableBackgroundColor || "#FFFFFF",
                }}
              >
                {/* Header */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${
                      previewDevice === "ipad"
                        ? columns.filter((c) => c !== "Discount").length
                        : columns.length
                    }, 1fr)`,
                    background: formValues?.headerBackgroundColor || "#F6F6F7",
                    borderBottom:
                      formValues?.borderWidth && formValues.borderWidth > 0
                        ? `${formValues.borderWidth}px ${formValues?.borderStyle || "solid"} ${formValues?.borderColor || "#E1E3E5"}`
                        : "none",
                    gap: "0px",
                  }}
                >
                  {(previewDevice === "ipad"
                    ? columns.filter((c) => c !== "Discount")
                    : columns
                  ).map((column, idx, arr) => (
                    <div
                      key={idx}
                      style={{
                        padding: "12px 16px",
                        borderRight:
                          idx === arr.length - 1
                            ? "none"
                            : formValues?.borderWidth &&
                                formValues.borderWidth > 0
                              ? `${formValues.borderWidth}px ${formValues?.borderStyle || "solid"} ${formValues?.borderColor || "#E1E3E5"}`
                              : "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent:
                          formValues?.headerTextAlign === "left"
                            ? "flex-start"
                            : formValues?.headerTextAlign === "right"
                              ? "flex-end"
                              : "center",
                        textAlign: formValues?.headerTextAlign || "center",
                        color: formValues?.headerTextColor || "#000000",
                        fontSize: `${formValues?.headerTextSize || 16}px`,
                        fontWeight: "medium",
                      }}
                    >
                      {column}
                    </div>
                  ))}
                </div>

                {/* Table rows */}
                <div>
                  {formValues?.discountRanges?.map((r, idx) => {
                    const price = Number(
                      previewingProduct?.variants?.[0]?.price ?? NaN,
                    );
                    const rowData = getTableRowData(
                      r,
                      price,
                      formValues?.tableStyle || "full-range-discounts",
                      !!formValues?.isSetQuantityTo,
                      !!formValues?.showAddToCart,
                    );

                    let processedRowData: React.ReactNode[] = [...rowData];

                    if (previewDevice === "ipad") {
                      const discountIndex = columns.indexOf("Discount");
                      const unitIndex = columns.indexOf("Unit price");

                      if (discountIndex !== -1 && unitIndex !== -1) {
                        const discountText = rowData[discountIndex];
                        const unitText = rowData[unitIndex];

                        const combinedUnitNode = (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                            }}
                          >
                            <span>{unitText}</span>
                            <div className="custom-badge-wrapper">
                              <Badge tone="success">{discountText as string}</Badge>
                            </div>
                          </div>
                        );

                        processedRowData = rowData
                          .map((d, i) => {
                            if (i === unitIndex) return combinedUnitNode;
                            return d;
                          })
                          .filter((_, i) => i !== discountIndex);
                      }
                    }

                    return (
                      <div
                        key={idx}
                        style={{
                          display: "grid",
                          gridTemplateColumns: `repeat(${processedRowData.length}, 1fr)`,
                          borderTop:
                            idx === 0
                              ? "none"
                              : formValues?.borderWidth &&
                                  formValues.borderWidth > 0
                                ? `${formValues.borderWidth}px ${formValues?.borderStyle || "solid"} ${formValues?.borderColor || "#E1E3E5"}`
                                : "none",
                          alignItems: "stretch",
                          gap: "0px",
                          background:
                            formValues?.tableBackgroundColor || "#FFFFFF",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background =
                            formValues?.tableHoverBackgroundColor || "#f5f5f5";
                          // Update text color for all cells in this row
                          const cells =
                            e.currentTarget.querySelectorAll("div > span");
                          cells.forEach((cell: any) => {
                            cell.style.color =
                              formValues?.tableHoverTextColor ||
                              formValues?.tableTextColor ||
                              "#303030";
                          });
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background =
                            formValues?.tableBackgroundColor || "#FFFFFF";
                          // Reset text color for all cells in this row
                          const cells =
                            e.currentTarget.querySelectorAll("div > span");
                          cells.forEach((cell: any) => {
                            cell.style.color =
                              formValues?.tableTextColor || "#303030";
                          });
                        }}
                      >
                        {processedRowData.map((data, dataIdx) => (
                          <div
                            key={dataIdx}
                            style={{
                              padding: "14px 16px",
                              borderRight:
                                dataIdx === processedRowData.length - 1
                                  ? "none"
                                  : formValues?.borderWidth &&
                                      formValues.borderWidth > 0
                                    ? `${formValues.borderWidth}px ${formValues?.borderStyle || "solid"} ${formValues?.borderColor || "#E1E3E5"}`
                                    : "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              textAlign: "center",
                              color: formValues?.tableTextColor || "#303030",
                            }}
                          >
                            {typeof data === "string" ? (
                              <span
                                style={{
                                  color:
                                    formValues?.tableTextColor || "#303030",
                                }}
                              >
                                {data}
                              </span>
                            ) : (
                              data
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </BlockStack>
      </Card>
    </BlockStack>
  );
}
