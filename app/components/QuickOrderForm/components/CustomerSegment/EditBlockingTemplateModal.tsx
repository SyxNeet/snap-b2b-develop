import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Divider,
  Grid,
  InlineStack,
  Link,
  Modal,
  Scrollable,
  Select,
  Text,
  // TextField,
} from "@shopify/polaris";
import { type Field } from "@shopify/react-form";
import { useCallback, useState } from "react";
import { ColorPicker } from "~/components/common/ColorPicker";
import DropZoneFileUpload from "~/components/common/DropZone/DropZone";
import { RichTextEditor } from "~/components/common/RichTextEditor/RichTextEditor.client";
import { type BlockingTemplate } from "~/utils/interfaces/quick-order-form";
import "~/components/QuickOrderForm/styles/blocking-template-rich-text-editor.css";

interface Props {
  blockingTemplate: Field<BlockingTemplate>;
  isShowCopyright: boolean;
}

export const ModalEditBlockingTemplate = (props: Props) => {
  const [active, setActive] = useState(false);

  const handleChange = useCallback(() => {
    setActive(!active);

    document.body.style.overflow = active ? "auto" : "hidden";
  }, [active]);

  const optionsBgBlocking = [
    { label: "Background color", value: "color" },
    { label: "Background image", value: "image" },
  ];

  const activator = (
    <Button variant="primary" onClick={handleChange}>
      Edit blocking template
    </Button>
  );

  // HTML processing and cleaning
  const sanitizeContent = (content: string) => {
    if (!content) return "";
    return content.replace(
      /<(?!\/?(p|br|b|strong|i|em|u|ul|ol|li|a|blockquote)[^>]*>)[^>]*>/g,
      "",
    );
  };
  // handling the assignment of content to the DOM
  const handleRichTextRef = (el: HTMLElement | null, content: string) => {
    if (el) {
      el.innerHTML = sanitizeContent(content);
    }
  };

  return (
    <Modal
      activator={activator}
      open={active}
      onClose={handleChange}
      title="Customize the blocking page to display restrictions"
      secondaryActions={[
        {
          content: "Close",
          onAction: handleChange,
        },
      ]}
      size="large"
    >
      <Modal.Section flush>
        <Grid gap={{ xs: "0" }}>
          <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
            <Box
              borderInlineEndWidth="025"
              borderColor="border"
              borderStyle="solid"
            >
              <Scrollable
                shadow
                style={{ height: "412px" }}
                focusable
                scrollbarGutter="stable"
                scrollbarWidth="thin"
              >
                <Box padding="400">
                  <BlockStack gap="400">
                    <Text as="p" variant="headingSm">
                      Design
                    </Text>

                    <Bleed marginInline="400" marginBlockEnd="100">
                      <Divider />
                    </Bleed>

                    <BlockStack gap="300">
                      <BlockStack gap="300">
                        <Text as="p" variant="headingSm">
                          Title
                        </Text>

                        <div className="blocking-template-title-editor">
                          <RichTextEditor
                            label="Text"
                            labelHidden
                            value={props.blockingTemplate.value.titleText}
                            onChange={(value: string) => {
                              props.blockingTemplate.onChange({
                                ...props.blockingTemplate.value,
                                titleText: value,
                              });
                            }}
                            placeholder="Enter text..."
                          />
                        </div>

                        <ColorPicker
                          label="Color"
                          color={props.blockingTemplate.value.titleTextColor}
                          onchangeColor={(value) => {
                            props.blockingTemplate.onChange({
                              ...props.blockingTemplate.value,
                              titleTextColor: value,
                            });
                          }}
                        />
                      </BlockStack>

                      <Bleed marginInline="400">
                        <Divider />
                      </Bleed>

                      <BlockStack gap="300">
                        <Text as="p" variant="headingSm">
                          Description
                        </Text>

                        <div className="blocking-template-description-editor">
                          <RichTextEditor
                            label="Text"
                            labelHidden
                            value={props.blockingTemplate.value.descriptionText}
                            onChange={(value) => {
                              props.blockingTemplate.onChange({
                                ...props.blockingTemplate.value,
                                descriptionText: value,
                              });
                            }}
                            placeholder="Enter text..."
                          />
                        </div>

                        <ColorPicker
                          label="Color"
                          color={
                            props.blockingTemplate.value.descriptionTextColor
                          }
                          onchangeColor={(value) => {
                            props.blockingTemplate.onChange({
                              ...props.blockingTemplate.value,
                              descriptionTextColor: value,
                            });
                          }}
                        />
                      </BlockStack>

                      <Bleed marginInline="400">
                        <Divider />
                      </Bleed>

                      <BlockStack gap="300">
                        <Text as="p" variant="headingSm">
                          Background
                        </Text>

                        <Select
                          label="Select type"
                          options={optionsBgBlocking}
                          onChange={(value) => {
                            props.blockingTemplate.onChange({
                              ...props.blockingTemplate.value,
                              backgroundType: value as "color" | "image",
                            });
                          }}
                          value={props.blockingTemplate.value.backgroundType}
                        />

                        {props.blockingTemplate.value.backgroundType ===
                        "color" ? (
                          <ColorPicker
                            label="Color"
                            color={
                              props.blockingTemplate.value.backgroundColor ??
                              "#ffffff"
                            }
                            onchangeColor={(value) => {
                              props.blockingTemplate.onChange({
                                ...props.blockingTemplate.value,
                                backgroundColor: value,
                              });
                            }}
                          />
                        ) : (
                          <DropZoneFileUpload
                            id="backgroundImage"
                            imageUrl={
                              props.blockingTemplate.value.backgroundImageUrl
                            }
                            onUploadToShopifySuccess={(imgUrl) => {
                              props.blockingTemplate.onChange({
                                ...props.blockingTemplate.value,
                                backgroundImageUrl: imgUrl,
                              });
                            }}
                            onRemoveLogo={() => {
                              props.blockingTemplate.onChange({
                                ...props.blockingTemplate.value,
                                backgroundImageUrl: "",
                              });
                            }}
                          />
                        )}
                      </BlockStack>

                      <Bleed marginInline="400">
                        <Divider />
                      </Bleed>

                      <BlockStack gap="300">
                        <Text as="p" variant="headingSm">
                          Logo (optional)
                        </Text>

                        <DropZoneFileUpload
                          id="logoImage"
                          imageUrl={props.blockingTemplate.value.logoUrl}
                          onUploadToShopifySuccess={(imgUrl) => {
                            props.blockingTemplate.onChange({
                              ...props.blockingTemplate.value,
                              logoUrl: imgUrl,
                            });
                          }}
                          onRemoveLogo={() => {
                            props.blockingTemplate.onChange({
                              ...props.blockingTemplate.value,
                              logoUrl: "",
                            });
                          }}
                        />
                      </BlockStack>
                    </BlockStack>
                  </BlockStack>
                </Box>
              </Scrollable>
            </Box>
          </Grid.Cell>

          <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
            <Box padding="400">
              <BlockStack gap="200">
                <Text as="p" variant="headingSm">
                  Preview
                </Text>

                <div
                  className="p-4 flex flex-col gap-4 justify-center items-center rounded-xl overflow-hidden"
                  style={{
                    background:
                      props.blockingTemplate.value.backgroundType === "color"
                        ? props.blockingTemplate.value.backgroundColor
                        : `center / cover no-repeat url(${props.blockingTemplate.value.backgroundImageUrl})`,
                    boxShadow:
                      " 1px 0px 0px 0px rgba(0, 0, 0, 0.13) inset, -1px 0px 0px 0px rgba(0, 0, 0, 0.13) inset, 0px -1px 0px 0px rgba(0, 0, 0, 0.17) inset, 0px 1px 0px 0px rgba(204, 204, 204, 0.50) inset, 0px 1px 0px 0px rgba(26, 26, 26, 0.07)",
                  }}
                >
                  <div className="h-[288px] flex justify-center items-center">
                    <InlineStack gap="400" align="center" blockAlign="center">
                      {props.blockingTemplate.value.logoUrl && (
                        <div className="max-w-[80px] max-h-[80px] overflow-hidden">
                          <img
                            className="w-full h-full object-cover object-center"
                            src={props.blockingTemplate.value.logoUrl}
                            alt="Lock icon"
                          />
                        </div>
                      )}

                      <Box maxWidth="214px">
                        <BlockStack
                          gap="200"
                          align="center"
                          inlineAlign="center"
                        >
                          <div
                            className="blocking-template-block-text-editor text-[20px] leading-6 text-center pointer-events-none"
                            style={{
                              color:
                                props.blockingTemplate.value.titleTextColor,
                            }}
                            ref={(el) =>
                              handleRichTextRef(
                                el,
                                props.blockingTemplate.value.titleText,
                              )
                            }
                          />
                          <div
                            className="blocking-template-block-text-editor text[12x] leading-4 text-center pointer-events-none"
                            style={{
                              color:
                                props.blockingTemplate.value
                                  .descriptionTextColor,
                            }}
                            ref={(el) =>
                              handleRichTextRef(
                                el,
                                props.blockingTemplate.value.descriptionText,
                              )
                            }
                          />
                        </BlockStack>
                      </Box>
                    </InlineStack>
                  </div>

                  {props.isShowCopyright && (
                    <div className="pointer-events-none">
                      <Link
                        url="https://wizzcommerce.io"
                        target="_blank"
                        removeUnderline
                        monochrome
                      >
                        @ Wizzcommerce
                      </Link>
                    </div>
                  )}
                </div>
              </BlockStack>
            </Box>
          </Grid.Cell>
        </Grid>
      </Modal.Section>
    </Modal>
  );
};
