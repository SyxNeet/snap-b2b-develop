import { useLoaderData } from "@remix-run/react";
import {
  Bleed,
  BlockStack,
  Box,
  Card,
  Divider,
  InlineGrid,
  InlineStack,
  SkeletonDisplayText,
  Text,
} from "@shopify/polaris";
import { useState, useEffect, useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { formatMoney } from "~/utils/helper";
import { usePreviewProductData } from "~/hooks/use-preview-product-data";

export default function PreviewTaxDisplay() {
  const {
    graphqlData: {
      shop: {
        currencyFormats: { moneyFormat },
      },
    },
  } = useLoaderData<any>();
  const { watch } = useFormContext();
  const taxDisplay = watch("taxDisplay");
  const applyProductsType = watch("applyProducts.type");
  const applyProductsSpecific = watch("applyProducts.productSpecific");
  const applyProductsCollection = watch("applyProducts.collectionSpecific");
  const includeTaxInPrice = watch("includeTaxInPrice");
  const [isLoading, setIsLoading] = useState(true);

  // Memoize item type and ID calculation to avoid recalculation on every render
  const { itemType, firstItemId } = useMemo(() => {
    const applyType = applyProductsType?.[0];
    let calculatedItemType: "product" | "collection" | "all-product";
    let calculatedFirstItemId: string | null = null;

    if (applyType === "specific_products") {
      // If specific products selected, use first one; otherwise fallback to first product with image
      if (applyProductsSpecific && applyProductsSpecific.length > 0) {
        calculatedItemType = "product";
        calculatedFirstItemId = applyProductsSpecific[0]?.id || null;
      } else {
        calculatedItemType = "all-product";
        calculatedFirstItemId = null;
      }
    } else if (applyType === "specific_collections") {
      // If specific collections selected, use first one; otherwise fallback to first product with image
      if (applyProductsCollection && applyProductsCollection.length > 0) {
        calculatedItemType = "collection";
        calculatedFirstItemId = applyProductsCollection[0]?.id || null;
      } else {
        calculatedItemType = "all-product";
        calculatedFirstItemId = null;
      }
    } else if (applyType === "all_products") {
      calculatedItemType = "all-product";
      calculatedFirstItemId = null;
    } else {
      calculatedItemType = "all-product"; // Default fallback
      calculatedFirstItemId = null;
    }

    return { itemType: calculatedItemType, firstItemId: calculatedFirstItemId };
  }, [applyProductsType, applyProductsSpecific, applyProductsCollection]);

  const { itemData, isLoading: isItemLoading } = usePreviewProductData(
    firstItemId,
    itemType,
  );

  useEffect(() => {
    setIsLoading(true);

    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [
    applyProductsType,
    applyProductsSpecific,
    applyProductsCollection,
    includeTaxInPrice,
  ]);

  // Memoize product calculations to avoid recalculation on every render
  const {
    productPrice,
    productImage,
    productTitle,
    productPriceExc,
    productPriceInc,
  } = useMemo(() => {
    // Product image
    const image =
      itemData?.featuredImage?.url ||
      itemData?.products?.nodes?.[0]?.featuredImage?.url ||
      itemData?.image?.url ||
      (applyProductsType?.[0] === "specific_products"
        ? applyProductsSpecific?.[0]?.featuredImage?.url
        : applyProductsCollection?.[0]?.image?.url);

    // Product title
    const title =
      (itemType === "product" || itemType === "all-product"
        ? itemData?.title
        : null) ||
      itemData?.products?.nodes?.[0]?.title ||
      itemData?.title ||
      (applyProductsType?.[0] === "specific_products"
        ? applyProductsSpecific?.[0]?.title
        : applyProductsCollection?.[0]?.title);

    // Product price with null/undefined safety
    const basePrice =
      itemData?.variants?.nodes?.[0]?.price ||
      itemData?.products?.nodes?.[0]?.variants?.nodes?.[0]?.price ||
      applyProductsSpecific?.[0]?.priceExc;

    // Default 10% tax rate
    const taxRate = 0.1;

    // Safe calculation with fallback values
    const safeBasePrice = basePrice
      ? parseFloat(basePrice)
      : applyProductsSpecific?.[0]?.priceExc || 0;

    // Calculate prices based on includeTaxInPrice setting
    let safePriceExc, priceWithTax;

    if (includeTaxInPrice) {
      // If tax is included in price, the base price is the tax-inclusive price
      priceWithTax =
        safeBasePrice > 0
          ? safeBasePrice
          : applyProductsSpecific?.[0]?.priceInc || safeBasePrice;
      // Calculate exclusive price by removing tax
      safePriceExc = priceWithTax / (1 + taxRate);
    } else {
      // If tax is not included, the base price is the tax-exclusive price
      safePriceExc =
        safeBasePrice > 0
          ? safeBasePrice
          : applyProductsSpecific?.[0]?.priceExc || 0;
      // Calculate inclusive price by adding tax
      priceWithTax = safePriceExc * (1 + taxRate);
    }

    return {
      productPrice: basePrice,
      productImage: image,
      productTitle: title,
      productPriceExc: safePriceExc,
      productPriceInc: priceWithTax,
    };
  }, [
    itemData,
    itemType,
    applyProductsType,
    applyProductsSpecific,
    applyProductsCollection,
    includeTaxInPrice,
  ]);

  // Loading state for preview
  const isAnyLoading = isLoading || isItemLoading;
  return (
    <div className="sticky top-0">
      <BlockStack gap="400">
        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <Text as="h2" variant="headingSm">
              Preview
            </Text>

            <Bleed marginInline="400">
              <Divider />
            </Bleed>

            <Box paddingBlock="500">
              <InlineGrid
                gap="400"
                columns={{ xs: "auto 1fr" }}
                alignItems="start"
              >
                {isAnyLoading ? (
                  <Box
                    as="div"
                    width="100px"
                    minHeight="100px"
                    background="bg-fill-tertiary"
                    borderRadius="200"
                  />
                ) : (
                  <span className="w-[100px] h-[100px]">
                    <img
                      className="w-full h-full object-cover object-center rounded-[8px]"
                      src={productImage || ""}
                      alt={productTitle}
                    />
                  </span>
                )}

                <BlockStack gap="800">
                  <BlockStack gap="200">
                    {isAnyLoading ? (
                      <div className="animate-pulse">
                        <SkeletonDisplayText size="small" />
                      </div>
                    ) : (
                      <Text as="p" variant="bodyLg" fontWeight="medium">
                        {productTitle}
                      </Text>
                    )}
                    {isAnyLoading ? (
                      <div className="animate-pulse">
                        <SkeletonDisplayText size="small" />
                      </div>
                    ) : (
                      <Text as="p" variant="bodyLg" fontWeight="medium">
                        {formatMoney(+productPrice, moneyFormat)}
                      </Text>
                    )}
                    <InlineStack gap="100" blockAlign="center">
                      {taxDisplay.type !== "only_include_tax" && (
                        <>
                          {isAnyLoading ? (
                            <span className="animate-pulse w-[70px]">
                              <SkeletonDisplayText size="small" />
                            </span>
                          ) : (
                            <p
                              className={`text-[${taxDisplay.exclFontSize}px] font-[450] leading-normal text-[${taxDisplay.exclColor}]`}
                              style={{
                                color: taxDisplay.exclColor,
                                fontSize: `${taxDisplay.exclFontSize}px`,
                              }}
                            >
                              {formatMoney(productPriceExc, moneyFormat)} exc.{" "}
                              {taxDisplay.taxType}
                            </p>
                          )}
                        </>
                      )}

                      {taxDisplay.type === "both_prices" && (
                        <span className="w-[1px] h-[20px] bg-[#303030]"></span>
                      )}

                      {taxDisplay.type !== "only_exclude_tax" && (
                        <>
                          {isAnyLoading ? (
                            <span className="animate-pulse w-[70px]">
                              <SkeletonDisplayText size="small" />
                            </span>
                          ) : (
                            <p
                              className={`text-[${taxDisplay.incFrontSize}px] font-[450] leading-normal text-[${taxDisplay.incColor}]`}
                              style={{
                                color: taxDisplay.incColor,
                                fontSize: `${taxDisplay.incFrontSize}px`,
                              }}
                            >
                              {formatMoney(productPriceInc, moneyFormat)} inc.{" "}
                              {taxDisplay.taxType}
                            </p>
                          )}
                        </>
                      )}
                    </InlineStack>
                  </BlockStack>

                  <div className="px-2 py-3 bg-[#E3E3E3] rounded-[8px] flex justify-center items-center text-center">
                    Add to cart
                  </div>
                </BlockStack>
              </InlineGrid>
            </Box>
          </BlockStack>
        </Card>
      </BlockStack>
    </div>
  );
}
