import {
  BlockStack,
  Box,
  Card,
  ChoiceList,
  Icon,
  InlineStack,
  Select,
  Text,
  Tooltip,
} from "@shopify/polaris";
import { InfoIcon } from "@shopify/polaris-icons";
import { Controller, useFormContext } from "react-hook-form";
import type { HidePriceSetting } from "~/interfaces/hide-price";

interface Props {
  registrationFormOptions: {
    value: string;
    label: string;
  }[];
}

export function ShowRegistrationFormButton({ registrationFormOptions }: Props) {
  const {
    control,
    watch,
    formState: { errors },
  } = useFormContext<HidePriceSetting>();

  return (
    <Card roundedAbove="xs">
      <BlockStack gap="300">
        <InlineStack gap="200" blockAlign="center" align="start">
          <Text as="h2" variant="headingSm">
            Show "Registration form" button
          </Text>
          <Tooltip content='Make sure you have created a "Registration form" before'>
            <Icon source={InfoIcon} tone="subdued" />
          </Tooltip>
        </InlineStack>

        <Controller
          control={control}
          name="isShowRegistrationFormButton.value"
          render={({ field }) => (
            <ChoiceList
              disabled={watch("logic") === "do_not_hide_price"}
              title="Show 'Registration form' button"
              titleHidden
              choices={[
                { label: "No", value: "no" },
                {
                  label: "Yes",
                  value: "yes",
                  renderChildren: (isSelected: boolean) =>
                    isSelected &&
                    watch("logic") !== "do_not_hide_price" && (
                      <Box
                        maxWidth="500px"
                        width="100%"
                        paddingBlockStart="100"
                      >
                        <Controller
                          control={control}
                          name="isShowRegistrationFormButton.registrationForm.handle"
                          render={({ field }) => (
                            <Select
                              label="Registration form list"
                              options={registrationFormOptions}
                              onChange={(selected: string) => {
                                field.onChange(selected);
                              }}
                              value={field.value}
                              placeholder="Select registration form"
                              error={
                                errors.isShowRegistrationFormButton
                                  ?.registrationForm?.handle?.message
                              }
                              onFocus={() => {
                                if (
                                  !registrationFormOptions.some(
                                    (option) =>
                                      option.value ===
                                      watch(
                                        "isShowRegistrationFormButton.registrationForm.handle",
                                      ),
                                  )
                                ) {
                                  field.onChange("");
                                }
                              }}
                            />
                          )}
                          rules={{
                            validate: (value) => {
                              if (
                                watch("isShowRegistrationFormButton.value") ===
                                  "yes" &&
                                (!value ||
                                  !registrationFormOptions.some(
                                    (option) => option.value === value,
                                  ))
                              ) {
                                return "Please select a registration form";
                              }
                            },
                          }}
                        />
                      </Box>
                    ),
                },
              ]}
              selected={[field.value]}
              onChange={(selected: string[]) => {
                field.onChange(selected[0]);
              }}
            />
          )}
        />
      </BlockStack>
    </Card>
  );
}
