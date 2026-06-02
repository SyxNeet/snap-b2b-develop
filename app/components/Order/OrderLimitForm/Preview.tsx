import { Icon as IconifyIcon } from "@iconify/react";
import { useLoaderData } from "@remix-run/react";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import {
  Bleed,
  BlockStack,
  Button,
  ButtonGroup,
  Card,
  Divider,
  Image,
  InlineStack,
  Text,
} from "@shopify/polaris";
import { DesktopIcon, MobileIcon } from "@shopify/polaris-icons";
import { useCallback, useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { OrderLimitFormData } from "~/modules/order-limit/schemas/order-limit.schema";
import { formatMoney } from "~/utils/helper";

// Generate preview message based on limit settings
function getPreviewMessage(limitLevel: string, limitType: string): string {
  const messages: Record<string, Record<string, string>> = {
    PER_VARIANT: {
      MIN_ORDER_QUANTITY: `You must choose at least {{limit_variant}} products for each option`,
      MAX_ORDER_QUANTITY: `You can only choose up to {{limit_variant}} products for each option`,
      MIN_ORDER_AMOUNT: `The amount for each option must be greater than (or equal to) {{limit_variant}}`,
      MAX_ORDER_AMOUNT: `The amount for each option must be less than (or equal to) {{limit_variant}}`,
    },
    PER_PRODUCT: {
      MIN_ORDER_QUANTITY: `You must choose at least {{limit_variant}} products for this item`,
      MAX_ORDER_QUANTITY: `You can only choose up to {{limit_variant}} products for this item`,
      MIN_ORDER_AMOUNT: `The amount for this item must be greater than (or equal to) {{limit_variant}}`,
      MAX_ORDER_AMOUNT: `The amount for this item must be less than (or equal to) {{limit_variant}}`,
    },
    PER_ORDER: {
      MIN_ORDER_QUANTITY: `You must choose at least {{limit_variant}} products`,
      MAX_ORDER_QUANTITY: `You can only choose up to {{limit_variant}} products`,
      MIN_ORDER_AMOUNT: `Your order amount must be greater than (or equal to) {{limit_variant}}`,
      MAX_ORDER_AMOUNT: `Your order amount must be less than (or equal to) {{limit_variant}}`,
    },
  };

  return messages[limitLevel]?.[limitType] || "";
}

const MODAL_ID = "my-modal";

export function Preview() {
  const [activeButtonIndex, setActiveButtonIndex] = useState(0);
  // const [previewingProduct, setPreviewingProduct] = useState<any>(null);

  const { watch, setValue } = useFormContext<OrderLimitFormData>();
  const loaderData = useLoaderData<any>();

  const limitLevel = watch("limitLevel");
  const limitType = watch("limitType");
  const limitValue = watch("limitValue");
  const warningIcon = watch("warningIcon");
  const warningMessage = watch("warningMessage");
  const backgroundColor = watch("backgroundColor") || "#FFF8DB";
  const textColor = watch("textColor") || "#8E1F0B";
  const textSize = watch("textSize") || 12;
  const productTarget = watch("applyProductType");
  const applyProductValue = watch("applyProductValue");
  const previewProduct = watch("previewProduct");

  const previewMessageFromSettings = getPreviewMessage(limitLevel, limitType);

  // Use single source: warningMessage as the template; if empty, use default
  const previewMessageTemplate =
    (warningMessage || "").trim() || previewMessageFromSettings;

  const moneyFormat =
    loaderData.graphqlData?.shop?.currencyFormats?.moneyFormat;
  const replacementValue =
    limitType === "MIN_ORDER_AMOUNT" || limitType === "MAX_ORDER_AMOUNT"
      ? formatMoney(+limitValue, moneyFormat)
      : String(limitValue);

  const previewMessage = previewMessageTemplate.replaceAll(
    "{{limit_variant}}",
    replacementValue,
  );

  const handleButtonClick = useCallback(
    (index: number) => {
      if (activeButtonIndex === index) return;
      setActiveButtonIndex(index);
    },
    [activeButtonIndex],
  );

  function handleClickDesktopIcon(index: number) {
    setActiveButtonIndex(index);
    shopify.modal.show(MODAL_ID);
  }

  useEffect(() => {
    async function fetchPreviewProduct() {
      function setProductData(productData: any) {
        setValue("previewProduct", {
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

      if (productTarget === "ALL_PRODUCTS") {
        const product = await fetch(`/api/admin/get-preview-product`, {
          method: "POST",
          body: JSON.stringify({
            applyTo: "all-products",
          }),
        });
        const productData = await product.json();
        setProductData(productData);
      } else if (productTarget === "SPECIFIC_PRODUCTS") {
        if (Array.isArray(applyProductValue) && applyProductValue.length > 0) {
          const product = await fetch(`/api/admin/get-preview-product`, {
            method: "POST",
            body: JSON.stringify({
              applyTo: "specific-products",
              specificProducts: applyProductValue,
            }),
          });
          const productData = await product.json();
          setProductData(productData);
        }
      } else if (productTarget === "SPECIFIC_COLLECTIONS") {
        if (Array.isArray(applyProductValue) && applyProductValue.length > 0) {
          const product = await fetch(`/api/admin/get-preview-product`, {
            method: "POST",
            body: JSON.stringify({
              applyTo: "specific-collections",
              specificCollections: applyProductValue,
            }),
          });
          const productData = await product.json();
          setProductData(productData);
        }
      }
    }

    fetchPreviewProduct();
  }, [productTarget, applyProductValue]);

  return (
    <BlockStack gap={"400"}>
      <Card roundedAbove="xs">
        <BlockStack gap={"400"}>
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h2" variant="headingMd">
              Preview
            </Text>
            <ButtonGroup variant="segmented">
              <Button
                pressed={activeButtonIndex === 0}
                onClick={() => handleButtonClick(0)}
                icon={MobileIcon}
              />
              <Button
                pressed={activeButtonIndex === 1}
                onClick={() => handleClickDesktopIcon(1)}
                icon={DesktopIcon}
              />
            </ButtonGroup>
          </InlineStack>
          <Bleed marginInline="400">
            <Divider />
          </Bleed>
          <BlockStack gap="200">
            <img
              alt="Product preview"
              src={previewProduct?.images?.[0]?.originalSrc}
              className="h-[331px]"
            />
            <Text as="h1" variant="headingLg">
              {previewProduct?.title}
            </Text>
            <Text as="h1" variant="headingXl">
              {formatMoney(+previewProduct?.variants?.[0]?.price, moneyFormat)}
            </Text>
            <BlockStack gap="200">
              <Text as="p" variant="bodyMd">
                Quantity
              </Text>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "135px",
                  height: "44px",
                  padding: "0 12px",
                  border: "1px solid #E3E3E3",
                  borderRadius: "12px",
                }}
              >
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0",
                    display: "flex",
                    alignItems: "center",
                    fontSize: "20px",
                    color: "#303030",
                  }}
                  onClick={() => {}}
                >
                  −
                </button>
                <Text as="span" variant="bodyLg" fontWeight="medium">
                  4
                </Text>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0",
                    display: "flex",
                    alignItems: "center",
                    fontSize: "20px",
                    color: "#303030",
                  }}
                  onClick={() => {}}
                >
                  +
                </button>
              </div>
            </BlockStack>
            <div
              style={{
                borderRadius: "12px",
                padding: "8px",
                backgroundColor: backgroundColor,
                color: textColor,
              }}
            >
              <div className="flex items-center gap-2">
                {warningIcon && (
                  <IconifyIcon
                    icon={warningIcon}
                    width="16"
                    height="16"
                    style={{ color: textColor }}
                  />
                )}
                <p style={{ fontSize: Number(textSize) }}>{previewMessage}</p>
              </div>
            </div>

            <Button variant="primary" size="large" fullWidth onClick={() => {}}>
              Add to cart
            </Button>
          </BlockStack>
        </BlockStack>
      </Card>

      <Modal
        id={MODAL_ID}
        variant="large"
        onHide={() => {
          setActiveButtonIndex(0);
        }}
      >
        <div
          style={{
            padding: "24px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "32px",
            maxWidth: "1000px",
            margin: "0 auto",
          }}
        >
          {/* Left column - Product image */}
          <div>
            <Image
              alt="Product preview"
              source={previewProduct?.images?.[0]?.originalSrc}
            />
          </div>

          {/* Right column - Product details */}
          <BlockStack gap="300">
            <Text as="h1" variant="heading2xl">
              {previewProduct?.title}
            </Text>
            <Text as="h2" variant="headingXl">
              {formatMoney(+previewProduct?.variants?.[0]?.price, moneyFormat)}
            </Text>
            <BlockStack gap="200">
              <Text as="p" variant="bodyMd">
                Quantity
              </Text>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "135px",
                  height: "44px",
                  padding: "0 12px",
                  border: "1px solid #E3E3E3",
                  borderRadius: "12px",
                }}
              >
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0",
                    display: "flex",
                    alignItems: "center",
                    fontSize: "20px",
                    color: "#303030",
                  }}
                  onClick={() => {}}
                >
                  −
                </button>
                <Text as="span" variant="bodyLg" fontWeight="medium">
                  4
                </Text>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0",
                    display: "flex",
                    alignItems: "center",
                    fontSize: "20px",
                    color: "#303030",
                  }}
                  onClick={() => {}}
                >
                  +
                </button>
              </div>
            </BlockStack>

            <div
              style={{
                borderRadius: "12px",
                padding: "8px",
                backgroundColor: backgroundColor,
                color: textColor,
              }}
            >
              <div className="flex items-center gap-2">
                {warningIcon && (
                  <IconifyIcon
                    icon={warningIcon}
                    width="16"
                    height="16"
                    style={{ color: textColor }}
                  />
                )}
                <p style={{ fontSize: Number(textSize) }}>{previewMessage}</p>
              </div>
            </div>

            <Button variant="primary" size="large" fullWidth onClick={() => {}}>
              Add to cart
            </Button>
          </BlockStack>
        </div>
        <TitleBar title="Preview desktop">
          <button
            variant="primary"
            onClick={() => {
              shopify.modal.hide(MODAL_ID);
            }}
          >
            Close
          </button>
        </TitleBar>
      </Modal>
    </BlockStack>
  );
}
