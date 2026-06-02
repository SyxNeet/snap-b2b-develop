import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Checkbox,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  DeleteIcon,
  DragHandleIcon,
  PlusCircleIcon,
} from "@shopify/polaris-icons";
import type { DynamicList, Field } from "@shopify/react-form";
import { useState } from "react";
import type { Form, Question } from "~/utils/interfaces/registration";
import { Knob } from "../common/Knob/Knob";
import { TextEditor } from "../common/TextEditor";
import { FormTitleConfig } from "./components/FormTitleConfig";
import HeaderConfig from "./components/HeaderConfig";

const optionValidation = [
  { label: "None", value: "none" },
  { label: "Email", value: "email" },
  { label: "Phone number", value: "phoneNumber" },
  { label: "URL", value: "url" },
  { label: "Number", value: "number" },
  { label: "Date time", value: "dateTime" },
];

const optionSaveAsTextResponse = [
  { label: "First name", value: "firstName" },
  { label: "Last name", value: "lastName" },
  { label: "Phone number", value: "phoneNumber" },
  { label: "Email", value: "email" },
  { label: "Password", value: "password" },
  { label: "Company", value: "company" },
  { label: "Address", value: "address" },
  { label: "City", value: "city" },
  { label: "Postal code", value: "postalCode" },
  { label: "Notes", value: "note" },
];

const optionSaveAsParagraph = [
  { label: "Address", value: "address" },
  { label: "Company", value: "company" },
  { label: "Notes", value: "note" },
];

export const CustomTab = ({
  title,
  subTitle,
  questions,
  editingQuestionId,
  isFormTitleSelected,
  setIsFormTitleSelected,
  isTranslationMode = false,
}: {
  title: Field<Form["title"]>;
  subTitle?: Field<Form["subTitle"]>;
  questions: DynamicList<Question>;
  editingQuestionId: any;
  isFormTitleSelected?: boolean;
  setIsFormTitleSelected?: (value: boolean) => void;
  isTranslationMode?: boolean;
}) => {
  const handleBackToElements = () => {
    editingQuestionId.onChange(undefined);
    // Reset form title selection when going back
    if (isFormTitleSelected && setIsFormTitleSelected) {
      setIsFormTitleSelected(false);
    }
  };

  // Early return for form title selection
  if (isFormTitleSelected && !editingQuestionId.value) {
    return (
      <FormTitleConfig
        title={title}
        subTitle={subTitle}
        onBack={handleBackToElements}
      />
    );
  }

  const index = questions.value?.findIndex(
    (question) => question.id === editingQuestionId.value,
  );
  const question = questions.fields[index];
  // Early return if no question found
  if (!question) return null;
  const { config, type } = question;

  const onChange = (value: Record<string, any>) => {
    config.onChange({
      ...config.value,
      ...value,
    });
  };

  const renderField = (field: string) => {
    // Define which fields are translatable (can be edited in translation mode)
    const translatableFields = ['label', 'description', 'errorMessage', 'placeholder', 'options'];
    const isFieldDisabled = isTranslationMode && !translatableFields.includes(field);

    switch (field) {
      case "label":
        return (
          <TextField
            label="Label"
            id="label"
            value={config?.value?.label}
            onChange={(value) => {
              onChange({
                label: value,
              });
            }}
            onBlur={() => {
              const oldValue = config.value.label;
              const newValue =
                oldValue?.trim() || `Question ${question.id.value}`;
              if (newValue !== oldValue)
                onChange({
                  label: newValue,
                });
            }}
            autoComplete="off"
          />
        );
      case "description":
        return (
          <TextField
            label="Description (Optional)"
            value={config?.value?.description}
            id="description"
            multiline={4}
            onChange={(value) => {
              onChange({
                description: value,
              });
            }}
            onBlur={() => {
              const oldValue = config.value.description;
              const newValue = oldValue?.trim();
              if (newValue !== oldValue)
                onChange({
                  description: newValue,
                });
            }}
            autoComplete="off"
          />
        );
      case "errorMessage":
        return (
          <TextField
            label="Error message"
            value={config?.value?.errorMessage}
            id="errorMessage"
            onChange={(value) => {
              onChange({
                errorMessage: value,
              });
            }}
            autoComplete="off"
          />
        );

      case "required":
        return (
          <InlineStack gap="200" align="space-between">
            <Text as="p" variant="bodyMd">
              Required
            </Text>
            <div style={{ opacity: isFieldDisabled ? 0.5 : 1, pointerEvents: isFieldDisabled ? 'none' : 'auto' }}>
              <Knob
                ariaLabel="Required field"
                selected={config?.value?.required}
                onClick={() => {
                  if (isFieldDisabled) return;
                  onChange({
                    required: !config?.value?.required,
                  });
                }}
              />
            </div>
          </InlineStack>
        );

      case "options":
        // Only show config options for dropdownType: custom
        const dropType = config?.value?.dropType ?? "custom";
        if (type.value === "dropdown" && dropType !== "custom") {
          return null; // Don't show config options for dropdownType: country/state
        }

        // Handle adding/removing options when needed
        if (type.value === "dropdown" && dropType === "custom") {
          // Add default options if not already present
          if (!config?.value?.options || config.value.options.length === 0) {
            onChange({
              options: [
                { value: "Option 1", highlight: false },
                { value: "Option 2", highlight: false },
                { value: "Option 3", highlight: false },
              ],
            });
          }
        }

        return (
          <DragDropContext
            onDragEnd={({ source, destination }) => {
              if (!destination) {
                return;
              }
              const newOptions = config?.value.options;
              const [removed] = newOptions.splice(source.index, 1);
              newOptions.splice(destination?.index, 0, removed);
              onChange({
                options: newOptions,
              });
            }}
          >
            <BlockStack gap="100">
              <InlineGrid
                gap="200"
                columns={{
                  xs: "2fr .5fr",
                  sm: "3fr .5fr",
                  md: "5fr .5fr",
                  lg: "2.6fr .8fr",
                }}
                alignItems="center"
              >
                <Box paddingInlineStart="1000">
                  <Text as="p" variant="bodyMd">
                    Option value
                  </Text>
                </Box>

                {type.value !== "dropdown" && (
                  <Text as="p" variant="bodyMd">
                    Default
                  </Text>
                )}
              </InlineGrid>

              <Droppable droppableId="options">
                {(provided, snapshot) => (
                  <div {...provided.droppableProps} ref={provided.innerRef}>
                    {config?.value?.options?.map(
                      (option: any, index: number) => (
                        <RenderOption
                          key={index}
                          index={index}
                          option={option}
                          questionType={type.value}
                          isTranslationMode={isTranslationMode}
                          onchangeValue={(val: string) => {
                            onChange({
                              options: config?.value?.options.map(
                                (o: any, ind: number) =>
                                  ind === index ? { ...o, value: val } : o,
                              ),
                            });
                          }}
                          onChangeHighlight={(val: boolean) => {
                            onChange({
                              options: config?.value?.options?.map(
                                (o: any, ind: number) => ({
                                  ...o,
                                  highlight:
                                    ind === index
                                      ? val
                                      : val && type.value === "multipleChoice"
                                        ? false
                                        : o.highlight,
                                }),
                              ),
                            });
                          }}
                          onDelete={() => {
                            if (isTranslationMode) return; // Disable in translation mode
                            const newOptions = [...config?.value?.options];
                            newOptions.splice(index, 1);
                            onChange({ options: newOptions });
                          }}
                        />
                      ),
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              <button
                onClick={() => {
                  if (isTranslationMode) return; // Disable in translation mode
                  onChange({
                    options: [
                      ...(config?.value?.options || []),
                      {
                        value: "Option " + (config?.value?.options?.length + 1),
                        highlight: false,
                      },
                    ],
                  });
                }}
                disabled={isTranslationMode}
                className={`outline-none border-none bg-none px-2 flex gap-1 w-fit text-[13px] font-[450] leading-5 ${
                  isTranslationMode
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-[#005BD3] hover:text-[#003cd3]"
                }`}
              >
                <Box>
                  <Icon source={PlusCircleIcon} tone="inherit" />
                </Box>
                Add option value
              </button>
            </BlockStack>
          </DragDropContext>
        );

      case "placeholder":
        return (
          <TextField
            label="Placeholder text"
            value={config?.value?.placeholder}
            onChange={(value: string) => {
              onChange({
                placeholder: value,
              });
            }}
            id="placeholder"
            onBlur={() => {
              onChange({
                placeholder: config?.value?.placeholder?.trim() || "",
              });
            }}
            autoComplete="off"
          />
        );

      case "saveAs":
        return (
          <Select
            label="Save as"
            helpText="Choose to save in which field of Shopify customer profile"
            disabled={isFieldDisabled}
            options={(type.value === "textResponse"
              ? optionSaveAsTextResponse
              : optionSaveAsParagraph
            ).map((option) =>
              existingSaveAss.includes(option.value)
                ? { ...option, disabled: true }
                : option,
            )}
            onChange={(val) => {
              if (isFieldDisabled) return;
              onChange({
                saveAs: val,
                validate: val === "note" ? "none" : undefined,
                placeholder: "",
                ...(["email"].includes(val) ? { required: true } : {}),
              });
            }}
            id="saveAs"
            value={config?.value?.saveAs}
          />
        );

      case "validate":
        return (
          <>
            <Select
              label="Validation"
              options={optionValidation}
              id="validate"
              value={config?.value?.validate}
              onChange={(val) => {
                onChange({
                  validate: val,
                  placeholder: "",
                });
              }}
            />
          </>
        );

      case "dropType":
        // Check if form already has questions with specific dropType
        const hasCountry = questions.value?.some(
          (q) =>
            q.id !== editingQuestionId.value &&
            q.type === "dropdown" &&
            q.config?.dropType === "country",
        );

        const hasState = questions.value?.some(
          (q) =>
            q.id !== editingQuestionId.value &&
            q.type === "dropdown" &&
            q.config?.dropType === "state",
        );

        return (
          <Select
            label="Dropdown type"
            disabled={isFieldDisabled}
            options={[
              {
                label: "Custom",
                value: "custom",
                disabled: false,
              },
              {
                label: "Country",
                value: "country",
                disabled: hasCountry,
              },
              {
                label: "State/Region",
                value: "state",
                disabled: hasState,
              },
            ]}
            id="dropType"
            value={config?.value?.dropType ?? "custom"}
            onChange={(val) => {
              if (isFieldDisabled) return;
              const updates: any = {
                ...config.value,
                dropType: val,
              };

              // Clear options when switching to country/state
              if (val === "country" || val === "state") {
                updates.options = [];
              }
              // Keep current options or add default when switching back to custom
              onChange(updates);
            }}
          />
        );

      case "columnWidth":
        return (
          <Select
            label="Column width"
            disabled={isFieldDisabled}
            options={[
              { label: "33%", value: "33" },
              { label: "50%", value: "50" },
              { label: "100%", value: "100" },
            ]}
            id="columnWidth"
            value={config?.value?.columnWidth ?? "100"}
            onChange={(val) => {
              if (isFieldDisabled) return;
              onChange({
                ...config.value,
                columnWidth: val,
              });
            }}
          />
        );

      case "hideLabel":
        return (
          <InlineStack gap="200" align="space-between">
            <Text as="p" variant="bodyMd">
              Hide label
            </Text>
            <div style={{ opacity: isFieldDisabled ? 0.5 : 1, pointerEvents: isFieldDisabled ? 'none' : 'auto' }}>
              <Knob
                ariaLabel="Hide label"
                selected={config?.value?.hideLabel || false}
                onClick={() => {
                  if (isFieldDisabled) return;
                  onChange({
                    hideLabel: !(config?.value?.hideLabel || false),
                  });
                }}
              />
            </div>
          </InlineStack>
        );

      case "allowMultipleFiles":
        return (
          <Checkbox
            label="Allow multiple files"
            checked={config?.value?.allowMultipleFiles || false}
            onChange={(checked: boolean) => {
              onChange({
                allowMultipleFiles: checked,
              });
            }}
          />
        );
    }
  };

  const existingSaveAss = questions.value
    .filter(
      (question) =>
        question.id !== editingQuestionId.value &&
        question.config.saveAs !== "note",
    )
    .map((question) => question.config.saveAs);

  switch (type.value) {
    case "multipleChoice":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig
              title="Multiple choice"
              onBack={handleBackToElements}
            />

            {renderField("label")}

            {renderField("description")}

            {renderField("errorMessage")}

            {renderField("columnWidth")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <Bleed marginInline="200">{renderField("options")}</Bleed>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          {renderField("required")}
        </Box>
      );

    case "checkbox":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig title="Checkbox" onBack={handleBackToElements} />

            {renderField("label")}

            {renderField("description")}

            {renderField("errorMessage")}

            {renderField("columnWidth")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <Bleed marginInline="200">{renderField("options")}</Bleed>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          {renderField("required")}
        </Box>
      );

    case "textResponse":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig title="Text response" onBack={handleBackToElements} />

            {renderField("label")}

            {renderField("description")}

            {renderField("columnWidth")}

            {renderField("saveAs")}

            {config?.value?.saveAs === "email" && renderField("placeholder")}

            {config.value?.saveAs === "note" && renderField("validate")}

            {config.value.validate === "email" && renderField("placeholder")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <BlockStack gap="300">
            {renderField("required")}

            {renderField("hideLabel")}
          </BlockStack>
        </Box>
      );

    case "paragraph":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig title="Paragraph" onBack={handleBackToElements} />

            {renderField("label")}

            {renderField("description")}

            {renderField("placeholder")}

            <TextField
              label="Multiline"
              type="number"
              id="multiline"
              value={config?.value?.multiline?.toString()}
              onChange={(value) => {
                const intValue = parseInt(value);
                if (!isNaN(intValue)) onChange({ multiline: +intValue });
              }}
              min={1}
              max={10}
              autoComplete="off"
            />

            {renderField("columnWidth")}

            {renderField("saveAs")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <BlockStack gap="300">
            {renderField("hideLabel")}

            {renderField("required")}
          </BlockStack>
        </Box>
      );

    case "fileUpload":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig title="File upload" onBack={handleBackToElements} />

            {renderField("label")}

            {renderField("allowMultipleFiles")}

            {renderField("description")}

            {renderField("columnWidth")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <BlockStack gap="300">
            {renderField("required")}

            {renderField("hideLabel")}
          </BlockStack>
        </Box>
      );

    case "dropdown":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig title="Dropdown" onBack={handleBackToElements} />

            {renderField("label")}

            {renderField("description")}

            {renderField("dropType")}

            {renderField("columnWidth")}
          </BlockStack>

          {(config?.value?.dropType ?? "custom") === "custom" && (
            <>
              <Bleed marginInline="400">
                <Box paddingBlock="400">
                  <Divider />
                </Box>
              </Bleed>

              <Bleed marginInline="200">{renderField("options")}</Bleed>
            </>
          )}
        </Box>
      );

    case "termAndCondition":
      return (
        <Box paddingInline="400" paddingBlockEnd="400">
          <BlockStack gap="300">
            <HeaderConfig
              title="Term and condition"
              onBack={handleBackToElements}
            />

            <BlockStack gap="100">
              <Text as="p" variant="bodyMd">
                Checkbox label
              </Text>
              <TextEditor
                theme="snow"
                onChange={(value) => {
                  onChange({ label: value });
                }}
                value={config.value.label}
                preserveWhitespace={false}
                modules={{
                  toolbar: {
                    container: [
                      ["bold", "italic", "underline"], // toggled buttons
                      ["link"],
                    ],
                  },
                }}
              />
            </BlockStack>

            {renderField("errorMessage")}

            {renderField("columnWidth")}
          </BlockStack>

          <Bleed marginInline="400">
            <Box paddingBlock="400">
              <Divider />
            </Box>
          </Bleed>

          <BlockStack gap={"400"}>
            <InlineStack gap="200" align="space-between">
              <Text as="p" variant="bodyMd">
                Checked by default
              </Text>
              <Knob
                ariaLabel="Checked by default"
                selected={config?.value?.checkedByDefault}
                onClick={() => {
                  onChange({
                    checkedByDefault: !config?.value?.checkedByDefault,
                  });
                }}
              />
            </InlineStack>

            {renderField("required")}
          </BlockStack>
        </Box>
      );
  }
};

const RenderOption = ({
  index,
  option,
  questionType,
  onChangeHighlight,
  onchangeValue,
  onDelete,
  isTranslationMode = false,
}: any) => {
  const [draggable, setDraggable] = useState(false);

  return (
    <Draggable
      key={index}
      draggableId={index.toString()}
      index={index}
      isDragDisabled={!draggable}
    >
      {(provided, snapshot) => (
        <div
          key={index}
          className={`rounded-lg p-2`}
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
        >
          <InlineGrid
            gap="200"
            columns={{ xs: "2.5fr .5fr" }}
            alignItems="center"
          >
            <InlineStack
              gap="200"
              align="start"
              blockAlign="center"
              wrap={false}
            >
              <button
                onMouseEnter={() => {
                  setDraggable(true);
                }}
                onMouseLeave={() => {
                  setDraggable(false);
                }}
                className="text-[#8A8A8A] hover:text-[#4a4a4a] cursor-move"
              >
                <Icon source={DragHandleIcon} tone="inherit" />
              </button>

              <Box width="100%">
                <TextField
                  label=""
                  value={option.value}
                  onChange={onchangeValue}
                  autoComplete="off"
                />
              </Box>
            </InlineStack>

            <InlineStack gap="200" align="end" blockAlign="center" wrap={false}>
              {questionType !== "dropdown" && !isTranslationMode && (
                <Knob
                  ariaLabel="Default option"
                  selected={option?.highlight}
                  onClick={() => {
                    onChangeHighlight(!option?.highlight);
                  }}
                />
              )}

              <Button
                icon={DeleteIcon}
                tone="critical"
                variant="plain"
                onClick={isTranslationMode ? undefined : onDelete}
                disabled={isTranslationMode}
              />
            </InlineStack>
          </InlineGrid>
        </div>
      )}
    </Draggable>
  );
};
