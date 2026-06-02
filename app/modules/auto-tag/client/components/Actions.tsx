import {
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  ChoiceList,
  DatePicker,
  FormLayout,
  Icon,
  Popover,
  Select,
  TextField,
} from "@shopify/polaris";
import { CalendarIcon, DeleteIcon } from "@shopify/polaris-icons";
import { useEffect, useRef, useState } from "react";
import type {
  Control,
  FieldArrayWithId,
  FieldErrors,
  FieldValues,
} from "react-hook-form";
import { Controller } from "react-hook-form";
import TextfieldTagInput from "~/components/TextfieldTagInput";

type Props<FormValues extends FieldValues> = {
  control: Control<FormValues>;
  errors: FieldErrors<FormValues>;
  unitOptions: { label: string; value: string }[];
  actionFields: FieldArrayWithId<any, "actions">[];
  triggerEvent: string;
  addAction: () => void;
  removeAction: (index: number) => void;
  fieldRefs: React.MutableRefObject<{ [key: string]: HTMLDivElement | null }>;
  setValue: (name: any, value: any, options?: any) => void;
};

function Actions<FormValues extends FieldValues>({
  control,
  errors,
  unitOptions,
  actionFields,
  addAction,
  removeAction,
  fieldRefs,
  triggerEvent,
  setValue,
}: Props<FormValues>) {
  function getActionTypeOptions() {
    switch (triggerEvent) {
      case "customer_created":
        return [
          {
            label: "Add customer's tag",
            value: "add_customer_tag",
          },
          {
            label: "Remove customer's Tag",
            value: "remove_customer_tag",
            disabled: true,
          },
          {
            label: "Add customer's note",
            value: "add_customer_note",
          },
          {
            label: "Add order's note",
            value: "add_order_note",
            disabled: true,
          },
          { label: "Add order's tag", value: "add_order_tag", disabled: true },

          {
            label: "Remove order's Tag",
            value: "remove_order_tag",
            disabled: true,
          },
        ];
      case "order_created":
        return [
          {
            label: "Add customer's tag",
            value: "add_customer_tag",
          },
          {
            label: "Remove customer's Tag",
            value: "remove_customer_tag",
          },
          {
            label: "Add customer's note",
            value: "add_customer_note",
          },
          { label: "Add order's note", value: "add_order_note" },
          { label: "Add order's tag", value: "add_order_tag" },
          {
            label: "Remove order's Tag",
            value: "remove_order_tag",
            disabled: true,
          },
        ];

      default:
        return [
          {
            label: "Add customer's tag",
            value: "add_customer_tag",
          },
          {
            label: "Remove customer's Tag",
            value: "remove_customer_tag",
          },
          {
            label: "Add customer's note",
            value: "add_customer_note",
          },
          { label: "Add order's note", value: "add_order_note" },
          { label: "Add order's tag", value: "add_order_tag" },
          {
            label: "Remove order's Tag",
            value: "remove_order_tag",
          },
        ];
    }
  }
  return (
    <BlockStack gap="600">
      {actionFields.map((field, index) => (
        <div key={field.id}>
          {/* {index > 0 && <Divider />} */}
          <BlockStack gap="0">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  flex: 1,
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                }}
              >
                <Controller
                  control={control as unknown as Control<any>}
                  name={`actions.${index}.actionType` as any}
                  render={({ field }) => (
                    <Select
                      label={`Action ${index + 1}`}
                      options={getActionTypeOptions()}
                      value={(field.value as string) ?? "add_customer_tag"}
                      onChange={(value) => {
                        field.onChange(value);
                        setValue(`actions.${index}.tagsInput`, "");
                      }}
                    />
                  )}
                />

                <Controller
                  control={control as unknown as Control<any>}
                  name={`actions.${index}.actionType` as any}
                  render={({ field: actionTypeField }) => {
                    const isTagAction = [
                      "add_customer_tag",
                      "remove_customer_tag",
                      "add_order_tag",
                      "remove_order_tag",
                    ].includes(actionTypeField.value as string);

                    if (isTagAction) {
                      return (
                        <Controller
                          control={control}
                          name={`actions.${index}.tagsInput` as any}
                          render={({ field }) => (
                            <TextfieldTagInput
                              value={field.value ? field.value.split(",") : []}
                              onAddTag={(tag) => {
                                const tagArray = (
                                  field.value ? field.value.split(",") : []
                                ) as string[];
                                const isExist = tagArray
                                  .map((item) => item.toLocaleLowerCase())
                                  .includes(tag.toLocaleLowerCase());
                                if (isExist) {
                                  return;
                                }
                                field.onChange([...tagArray, tag].join(","));
                              }}
                              onRemoveTag={(tag) => {
                                const tagArray = field.value
                                  ? field.value.split(",")
                                  : [];
                                field.onChange(
                                  tagArray
                                    .filter((t: string) => t !== tag)
                                    .join(","),
                                );
                              }}
                              errorMessage={
                                (errors as any)?.actions?.[index]?.tagsInput
                                  ?.message as string | undefined
                              }
                            />
                          )}
                        />
                      );
                    }

                    return (
                      <Controller
                        control={control as unknown as Control<any>}
                        name={`actions.${index}.tagsInput` as any}
                        render={({ field }) => (
                          <div
                            ref={(el) => {
                              fieldRefs.current[`actions.${index}.tagsInput`] =
                                el;
                            }}
                          >
                            <TextField
                              label={isTagAction ? "Tags" : "Note"}
                              value={(field.value as string) ?? ""}
                              onChange={(value) => field.onChange(value)}
                              autoComplete="off"
                              error={
                                (errors as any)?.actions?.[index]?.tagsInput
                                  ?.message as string | undefined
                              }
                              onBlur={() => {
                                field.onChange(field.value?.trim());
                              }}
                            />
                          </div>
                        )}
                      />
                    );
                  }}
                />
              </div>

              {actionFields.length > 1 && (
                <div
                  ref={(el) => {
                    fieldRefs.current[`action.${index}`] = el;
                  }}
                  style={{
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Button
                    variant="tertiary"
                    tone="critical"
                    onClick={() => removeAction(index)}
                    icon={DeleteIcon}
                    fullWidth
                  />
                </div>
              )}
            </div>

            <Controller
              control={control as unknown as Control<any>}
              name={`actions.${index}.actionType` as any}
              render={({ field: actionTypeField }) => (
                <>
                  {actionTypeField.value === "add_customer_tag" && (
                    <Controller
                      control={control as unknown as Control<any>}
                      name={`actions.${index}.autoSchedule` as any}
                      render={({ field }) => (
                        <Checkbox
                          label="Auto schedule"
                          checked={Boolean(field.value)}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  )}
                </>
              )}
            />

            <Controller
              control={control as unknown as Control<any>}
              name={`actions.${index}.actionType` as any}
              render={({ field: actionTypeField }) => (
                <Controller
                  control={control as unknown as Control<any>}
                  name={`actions.${index}.autoSchedule` as any}
                  render={({ field: autoField }) => (
                    <>
                      {actionTypeField.value === "add_customer_tag" &&
                      autoField.value ? (
                        <BlockStack gap="050">
                          <Controller
                            control={control as unknown as Control<any>}
                            name={`actions.${index}.scheduleType` as any}
                            render={({ field }) => {
                              const handleScheduleTypeChange = (
                                value: string[],
                              ) => {
                                const newType = value[0];
                                field.onChange(newType);

                                // Reset fields based on schedule type
                                if (newType === "date") {
                                  // Set schedule date to tomorrow
                                  const tomorrow = new Date();
                                  tomorrow.setDate(tomorrow.getDate() + 1);
                                  const tomorrowString =
                                    tomorrow.getFullYear() +
                                    "-" +
                                    String(tomorrow.getMonth() + 1).padStart(
                                      2,
                                      "0",
                                    ) +
                                    "-" +
                                    String(tomorrow.getDate()).padStart(2, "0");
                                

                                  // Reset number fields
                                  setValue(
                                    `actions.${index}.afterNumber` as any,
                                    "",
                                  );
                                  setValue(
                                    `actions.${index}.afterUnit` as any,
                                    "Minutes",
                                  );

                                  // Set date field to tomorrow
                                  setValue(
                                    `actions.${index}.scheduleDate` as any,
                                    tomorrowString,
                                  );
                                } else if (newType === "number") {
                                  // Reset date field
                                  setValue(
                                    `actions.${index}.scheduleDate` as any,
                                    "",
                                  );

                                  // Reset number fields
                                  setValue(
                                    `actions.${index}.afterNumber` as any,
                                    "",
                                  );
                                  setValue(
                                    `actions.${index}.afterUnit` as any,
                                    "Minutes",
                                  );
                                }
                              };

                              return (
                                <ChoiceList
                                  title=""
                                  choices={[
                                    { label: "Number", value: "number" },
                                    { label: "Date", value: "date" },
                                  ]}
                                  selected={[field.value as string]}
                                  onChange={handleScheduleTypeChange}
                                />
                              );
                            }}
                          />

                          <Controller
                            control={control as unknown as Control<any>}
                            name={`actions.${index}.scheduleType` as any}
                            render={({ field: typeField }) => (
                              <>
                                {typeField.value === "number" ? (
                                  <FormLayout>
                                    <FormLayout.Group condensed>
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.afterNumber` as any
                                        }
                                        render={({ field }) => (
                                          <div
                                            ref={(el) => {
                                              fieldRefs.current[
                                                `actions.${index}.afterNumber`
                                              ] = el;
                                            }}
                                          >
                                            <TextField
                                              label="After"
                                              type="number"
                                              value={
                                                (field.value as string) ?? ""
                                              }
                                              onChange={(value) =>
                                                field.onChange(value)
                                              }
                                              autoComplete="off"
                                              min={0}
                                              step={1}
                                              error={
                                                (errors as any)?.actions?.[
                                                  index
                                                ]?.afterNumber?.message as
                                                  | string
                                                  | undefined
                                              }
                                              onBlur={() => {
                                                field.onChange(
                                                  field.value?.trim(),
                                                );
                                              }}
                                            />
                                          </div>
                                        )}
                                      />
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.afterUnit` as any
                                        }
                                        render={({ field }) => (
                                          <Select
                                            label="Time unit"
                                            options={unitOptions}
                                            value={
                                              (field.value as string) ??
                                              "Minutes"
                                            }
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.autoAction` as any
                                        }
                                        render={({ field }) => (
                                          <Select
                                            label="Auto"
                                            options={[
                                              {
                                                label: "Update to",
                                                value: "Update to",
                                              },
                                              {
                                                label: "Remove",
                                                value: "Remove",
                                              },
                                            ]}
                                            value={
                                              (field.value as string) ??
                                              "Update to"
                                            }
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.autoAction` as any
                                        }
                                        render={({
                                          field: autoActionField,
                                        }) => (
                                          <>
                                            {autoActionField.value !==
                                              "Remove" && (
                                              <Controller
                                                control={
                                                  control as unknown as Control<any>
                                                }
                                                name={
                                                  `actions.${index}.newTag` as any
                                                }
                                                render={({ field }) => (
                                                  <div
                                                    ref={(el) => {
                                                      fieldRefs.current[
                                                        `actions.${index}.newTag`
                                                      ] = el;
                                                    }}
                                                  >
                                                    <TextfieldTagInput
                                                      value={
                                                        field.value
                                                          ? field.value.split(
                                                              ",",
                                                            )
                                                          : []
                                                      }
                                                      onAddTag={(tag) => {
                                                        const tagArray = (
                                                          field.value
                                                            ? field.value.split(
                                                                ",",
                                                              )
                                                            : []
                                                        ) as string[];
                                                        const isExist = tagArray
                                                          .map((item) =>
                                                            item.toLocaleLowerCase(),
                                                          )
                                                          .includes(
                                                            tag.toLocaleLowerCase(),
                                                          );
                                                        if (isExist) {
                                                          return;
                                                        }
                                                        field.onChange(
                                                          [
                                                            ...tagArray,
                                                            tag,
                                                          ].join(","),
                                                        );
                                                      }}
                                                      onRemoveTag={(tag) => {
                                                        const tagArray =
                                                          field.value
                                                            ? field.value.split(
                                                                ",",
                                                              )
                                                            : [];
                                                        field.onChange(
                                                          tagArray
                                                            .filter(
                                                              (t: string) =>
                                                                t !== tag,
                                                            )
                                                            .join(","),
                                                        );
                                                      }}
                                                      errorMessage={
                                                        (errors as any)
                                                          ?.actions?.[index]
                                                          ?.tagsInput
                                                          ?.message as
                                                          | string
                                                          | undefined
                                                      }
                                                    />
                                                  </div>
                                                )}
                                              />
                                            )}
                                          </>
                                        )}
                                      />
                                    </FormLayout.Group>
                                  </FormLayout>
                                ) : typeField.value === "date" ? (
                                  <FormLayout>
                                    <FormLayout.Group condensed>
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.scheduleDate` as any
                                        }
                                        render={({ field }) => (
                                          <div
                                            ref={(el) => {
                                              fieldRefs.current[
                                                `actions.${index}.scheduleDate`
                                              ] = el;
                                            }}
                                          >
                                            <DatePickerField
                                              label="On"
                                              value={
                                                (field.value as string) ?? ""
                                              }
                                              onChange={(value) => {
                                               
                                                field.onChange(value);
                                              }}
                                              error={
                                                (errors as any)?.actions?.[
                                                  index
                                                ]?.scheduleDate?.message as
                                                  | string
                                                  | undefined
                                              }
                                            />
                                          </div>
                                        )}
                                      />
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.autoAction` as any
                                        }
                                        render={({ field }) => (
                                          <Select
                                            label="Auto"
                                            options={[
                                              {
                                                label: "Update to",
                                                value: "Update to",
                                              },
                                              {
                                                label: "Remove",
                                                value: "Remove",
                                              },
                                            ]}
                                            value={
                                              (field.value as string) ??
                                              "Update to"
                                            }
                                            onChange={field.onChange}
                                          />
                                        )}
                                      />
                                      <Controller
                                        control={
                                          control as unknown as Control<any>
                                        }
                                        name={
                                          `actions.${index}.autoAction` as any
                                        }
                                        render={({
                                          field: autoActionField,
                                        }) => (
                                          <>
                                            {autoActionField.value !==
                                              "Remove" && (
                                              <Controller
                                                control={
                                                  control as unknown as Control<any>
                                                }
                                                name={
                                                  `actions.${index}.newTag` as any
                                                }
                                                render={({ field }) => (
                                                  <div
                                                    ref={(el) => {
                                                      fieldRefs.current[
                                                        `actions.${index}.newTag`
                                                      ] = el;
                                                    }}
                                                  >
                                                    <TextField
                                                      label="New tag"
                                                      value={field.value || ""}
                                                      onChange={(value) =>
                                                        field.onChange(value)
                                                      }
                                                      autoComplete="off"
                                                      placeholder="Enter new tag"
                                                      error={
                                                        (errors as any)
                                                          ?.actions?.[index]
                                                          ?.newTag?.message as
                                                          | string
                                                          | undefined
                                                      }
                                                    />
                                                  </div>
                                                )}
                                              />
                                            )}
                                          </>
                                        )}
                                      />
                                    </FormLayout.Group>
                                  </FormLayout>
                                ) : (
                                  <></>
                                )}
                              </>
                            )}
                          />
                        </BlockStack>
                      ) : (
                        <></>
                      )}
                    </>
                  )}
                />
              )}
            />
          </BlockStack>
        </div>
      ))}

      <div>
        <Button onClick={addAction}>+ Add another action</Button>
      </div>
    </BlockStack>
  );
}

// DatePickerField component
function DatePickerField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    value ? new Date(value) : new Date(),
  );
  const [{ month, year }, setDate] = useState({
    month: selectedDate.getMonth(),
    year: selectedDate.getFullYear(),
  });
  const formattedValue =
    selectedDate.getFullYear() +
    "-" +
    String(selectedDate.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(selectedDate.getDate()).padStart(2, "0");
  const datePickerRef = useRef<HTMLDivElement>(null);

  function handleInputValueChange() {
    // Keep empty for now as we handle date changes through the picker
  }

  function handleOnClose() {
    setVisible(false);
  }

  function handleMonthChange(month: number, year: number) {
    setDate({ month, year });
  }

  function handleDateSelection({ end: newSelectedDate }: { end: Date }) {
    setSelectedDate(newSelectedDate);
    setVisible(false);
    // Convert to local date string format (YYYY-MM-DD) to avoid timezone issues
    const localDateString =
      newSelectedDate.getFullYear() +
      "-" +
      String(newSelectedDate.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(newSelectedDate.getDate()).padStart(2, "0");
    onChange(localDateString);
  }

  useEffect(() => {
    if (value && value !== formattedValue) {
      const newDate = new Date(value);
      setSelectedDate(newDate);
      setDate({
        month: newDate.getMonth(),
        year: newDate.getFullYear(),
      });
    }
  }, [value, formattedValue]);

  useEffect(() => {
    if (selectedDate) {
      setDate({
        month: selectedDate.getMonth(),
        year: selectedDate.getFullYear(),
      });
    }
  }, [selectedDate]);

  return (
    <Box>
      <Popover
        active={visible}
        autofocusTarget="none"
        preferredAlignment="left"
        preferInputActivator={false}
        preferredPosition="below"
        preventCloseOnChildOverlayClick
        onClose={handleOnClose}
        activator={
          <TextField
            role="combobox"
            label={label}
            prefix={<Icon source={CalendarIcon} />}
            value={formattedValue}
            onFocus={() => setVisible(true)}
            onChange={handleInputValueChange}
            autoComplete="off"
            error={error}
          />
        }
      >
        <div ref={datePickerRef}>
          <Card>
            <DatePicker
              month={month}
              year={year}
              selected={selectedDate}
              onMonthChange={handleMonthChange}
              onChange={(date) => {
                handleDateSelection(date);
              }}
              disableDatesBefore={new Date()}
            />
          </Card>
        </div>
      </Popover>
    </Box>
  );
}

export default Actions;
