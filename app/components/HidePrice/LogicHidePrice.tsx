import {
  BlockStack,
  Box,
  Card,
  ChoiceList,
  SkeletonBodyText,
  Text,
} from "@shopify/polaris";
import { Controller, useFormContext } from "react-hook-form";
import { ClientOnly } from "remix-utils/client-only";
import type { HidePriceSetting } from "~/interfaces/hide-price";
import { RichTextEditor } from "../common/RichTextEditor/RichTextEditor.client";

export const LogicHidePrice = () => {
  const { control, watch } = useFormContext<HidePriceSetting>();
  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <Text as="h2" variant="headingSm">
          Logic
        </Text>

        <Controller
          control={control}
          name="logic"
          render={({ field }) => (
            <ChoiceList
              title="Logic"
              titleHidden
              choices={[
                { label: "No, do not hide price", value: "do_not_hide_price" },
                { label: "Hide price only", value: "hide_price_only" },
                {
                  label: "Hide price and show text",
                  value: "hide_price_and_show_text",
                  renderChildren(isSelected) {
                    return (
                      isSelected && (
                        <ClientOnly
                          fallback={
                            <BlockStack gap="100">
                              <Text as="p">
                                Notification template - loading...
                              </Text>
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
                            <Controller
                              control={control}
                              name="replacePriceWith"
                              render={({ field, fieldState }) => (
                                <RichTextEditor
                                  label="Default Editor"
                                  labelHidden
                                  error={fieldState.error?.message}
                                  placeholder="Enter text..."
                                  onChange={(value: string) => {
                                    field.onChange(value);
                                  }}
                                  value={field.value || "<p><br></p>"}
                                />
                              )}
                              rules={{
                                validate: (value) => {
                                  if (
                                    watch("logic") ===
                                      "hide_price_and_show_text" &&
                                    (!value || value === "<p><br></p>")
                                  ) {
                                    return "Cannot leave blank";
                                  }
                                  return true;
                                },
                              }}
                            />
                          )}
                        </ClientOnly>
                      )
                    );
                  },
                  // renderChildren: (isSelected: boolean) =>
                  //   isSelected && (
                  //     <Controller
                  //       control={control}
                  //       name="replacePriceWith"
                  //       render={({ field }) => (
                  //         <TextEditor
                  //           theme="snow"
                  //           onChange={(value) => field.onChange(value)}
                  //           value={field.value || ""}
                  //           preserveWhitespace={false}
                  //           modules={{
                  //             toolbar: {
                  //               container: [
                  //                 ["bold", "italic", "underline"], // toggled buttons
                  //                 ["link"],
                  //               ],
                  //             },
                  //           }}
                  //         />
                  //       )}
                  //       rules={{
                  //         validate: (value) => {
                  //           const plainText = htmlToText(
                  //             htmlToText(value || ""),
                  //           ).trim();
                  //           if (
                  //             watch("logic") === "hide_price_and_show_text" &&
                  //             !plainText
                  //           ) {
                  //             return "Cannot leave blank";
                  //           }
                  //           return true;
                  //         },
                  //       }}
                  //     />
                  //   ),
                },
              ]}
              selected={[field.value]}
              onChange={(selected: string[]) => {
                if (selected[0] !== "hide_price_and_show_text") {
                  // unregister("replacePriceWith");
                }
                field.onChange(selected[0]);
              }}
            />
          )}
        />
      </BlockStack>
    </Card>
  );
};
