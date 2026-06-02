import { Draggable, Droppable } from "@hello-pangea/dnd";
import {
  BlockStack,
  Box,
  Button,
  Checkbox,
  ChoiceList,
  Icon,
  InlineStack,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  DeleteIcon,
  DragHandleIcon,
  DuplicateIcon,
} from "@shopify/polaris-icons";
import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { type NetTermInput } from "../types";
import { generateRandomString } from "../utils";

interface NetTermPreviewProps {
  onElementClick: (element: any) => void;
  selectedElementId?: string;
  onDuplicateElement?: (element: any, index: number) => void;
  onDeleteElement?: (elementId: string) => void;
  onFormTitleClick?: () => void;
  isFormTitleSelected?: boolean;
  currentLanguageData?: any;
  isTranslationMode?: boolean;
  canDragAndDrop?: boolean;
  currentLanguageState?: any;
  activeLanguage?: string;
}

export const NetTermPreview = ({
  onElementClick,
  selectedElementId,
  onDuplicateElement,
  onDeleteElement,
  onFormTitleClick,
  isFormTitleSelected,
  currentLanguageData,
  isTranslationMode = false,
  canDragAndDrop = true,
  currentLanguageState,
  activeLanguage,
}: NetTermPreviewProps) => {
  const { watch } = useFormContext<NetTermInput>();
  const currentLanguageFormFields =
    currentLanguageState?.[activeLanguage || "Default"]?.formFields;
  const formName = watch("formName");
  const formFields = watch("formFields");

  // Use translated data if in translation mode
  const displayFormName =
    isTranslationMode && currentLanguageData?.formName
      ? currentLanguageData.formName
      : formName;

  const displayFormFields =
    isTranslationMode && currentLanguageData?.formFields
      ? currentLanguageData.formFields
      : currentLanguageFormFields;

  // Check if a special saveAs type is already used in the form
  const isSpecialSaveAsUsed = (saveAs: string) => {
    const specialTypes = [
      "EMAIL",
      "POSTAL_CODE",
      "ADDRESS",
      "CITY",
      "COUNTRY",
      "STATE",
    ];
    return specialTypes.includes(saveAs);
  };

  const getListStyle = (isDraggingOver: boolean) =>
    isDraggingOver
      ? {
          outline: "2px dashed #3b82f6",
          backgroundColor: "#eff6ff",
        }
      : {};

  return (
    <div className={`py-4 px-2 rounded-lg bg-white h-fit`}>
      <BlockStack gap="400">
        <BlockStack gap="300">
          <div
            className={`flex justify-center text-center p-2 rounded-md h-fit w-full cursor-pointer ${
              isFormTitleSelected ? "bg-[#f1f1f1]" : "hover:bg-[#f7f7f7]"
            }`}
            onClick={onFormTitleClick}
          >
            <Text as="h2" variant="headingSm" fontWeight="semibold">
              {displayFormName || "Checkout with Net Terms"}
            </Text>
          </div>

          <Droppable droppableId="netterm_preview" type="controls">
            {(provided: any, snapshot: any) => (
              <div
                ref={provided.innerRef}
                style={getListStyle(snapshot.isDraggingOver)}
                {...provided.droppableProps}
                className={`flex flex-wrap gap-x-[4px] gap-y-[0px] min-h-[200px] p-1 w-full rounded-lg`}
              >
                {formFields.length === 0 ? (
                  <div className="w-full text-center text-gray-500">
                    <Text as="p" variant="bodyMd" tone="subdued">
                      Drag form elements here to build your form.
                    </Text>
                  </div>
                ) : (
                  formFields.map((element, index) => {
                    const displayElement = displayFormFields.find(
                      (field: any) => {
                        return field.id === element.id;
                      },
                    );
                    return (
                      <FormElement
                        isTranslationMode={isTranslationMode}

                        key={element.id}
                        element={isTranslationMode ? displayElement || element : element}
                        index={index}
                        onElementClick={onElementClick}
                        selectedElementId={selectedElementId}
                        onDuplicateElement={onDuplicateElement}
                        onDeleteElement={onDeleteElement}
                        canDelete={
                          !isSpecialSaveAsUsed((element as any).saveAs)
                        }
                        canDragAndDrop={canDragAndDrop}
                      />
                      // <></>
                    );
                  })
                )}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </BlockStack>

        <div className="px-3 flex justify-end pointer-events-none">
          <Button variant="primary">Continue</Button>
        </div>
      </BlockStack>
    </div>
  );
};

const FormElement = ({
  isTranslationMode = false,
  element,
  index,
  onElementClick,
  selectedElementId,
  onDuplicateElement,
  onDeleteElement,
  canDelete,
  canDragAndDrop = true,
}: {
  element: any;
  isTranslationMode?: boolean;
  index: number;
  onElementClick: (element: any) => void;
  selectedElementId?: string;
  onDuplicateElement?: (element: any, index: number) => void;
  onDeleteElement?: (elementId: string) => void;
  canDelete: boolean;
  canDragAndDrop?: boolean;
}) => {
  const [draggable, setDraggable] = useState(false);
  const isSelected = selectedElementId === element.id;

  const getItemStyle = (isDragging: boolean, draggableStyle: any) => ({
    ...draggableStyle,
    userSelect: "none",
    ...(isDragging
      ? {
          outline: "1px dotted #818181",
          background: "#f1f1f1",
        }
      : {}),
  });

  const handleDuplicate = () => {
    if (onDuplicateElement) {
      onDuplicateElement(element, index);
    }
  };

  const handleDelete = () => {
    if (onDeleteElement) {
      onDeleteElement(element.id);
    }
  };

  const widthClass =
    element.columnWidth === "33"
      ? "w-[calc((100%-8px)/3)]"
      : element.columnWidth === "50"
        ? "w-[calc((100%-4px)/2)]"
        : "w-full";

  // Helper function to get display label
  const getDisplayLabel = () => {
    if (element.config?.label) return element.config.label;
    if (element?.placeholder) return element.placeholder;
    return "";
  };

  let chosenOptions: string[] = [];
  const getOptions = () => {
    return (
      element?.options?.map((option: any) => {
        const id = generateRandomString();
        if (option.isDefaultSelected) {
          chosenOptions.push(option.value + id);
        }
        return {
          label: isTranslationMode ? option.label : option.value, // Use label if available, fallback to value

          value: option.value + id,
        };
      }) || []
    );
  };
  const renderContent = () => {
    switch (element.type) {
      case "textResponse":
        return (
          <TextField
            label=""
            value=""
            placeholder={getDisplayLabel()}
            onChange={() => {}}
            requiredIndicator={element.isRequired}
            autoComplete="off"
          />
        );

      case "paragraph":
        return (
          <TextField
            label=""
            value=""
            placeholder={getDisplayLabel()}
            onChange={() => {}}
            requiredIndicator={element.isRequired}
            multiline={element?.multiline || 4}
            autoComplete="off"
          />
        );

      case "multipleChoice":
        return (
          <ChoiceList
            title=""
            choices={getOptions()}
            selected={chosenOptions}
            error=""
          />
        );

      case "checkbox":
        return (
          <ChoiceList
            title=""
            allowMultiple
            choices={getOptions()}
            selected={chosenOptions}
          />
        );

      case "dropdown":
        return (
          <Select
            label=""
            options={getOptions()}
            value={chosenOptions[0] || ""}
            onChange={() => {}}
          />
        );

      case "termsAndConditions": {
        return (
          <Checkbox
            label={<div dangerouslySetInnerHTML={{ __html: element.label }} />}
            checked={element?.isCheckedByDefault}
            onChange={() => {}}
          />
        );
      }

      case "fileUpload":
        return (
          <InlineStack gap="200" align="start" blockAlign="center">
            <Button variant="secondary">Choose file</Button>

            <Text as="span" variant="bodyMd" tone="subdued">
              No files selected
            </Text>
          </InlineStack>
        );

      default:
        return null;
    }
  };

  return (
    <Draggable
      draggableId={element.id}
      index={index}
      disableInteractiveElementBlocking
      isDragDisabled={!draggable || !canDragAndDrop}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`${widthClass} group p-2 flex flex-col cursor-pointer rounded-md h-fit ${
            isSelected ? "bg-[#f1f1f1]" : "hover:bg-[#f7f7f7]"
          }`}
          style={getItemStyle(
            snapshot.isDragging,
            provided.draggableProps.style,
          )}
          onClick={() => onElementClick(element)}
        >
          <InlineStack gap="100" align="space-between">
            {element.type !== "termsAndConditions" && (
              <BlockStack>
                {!element.isHideLabel && (
                  <Box
                    paddingBlockEnd={element?.description ? undefined : "200"}
                  >
                    <Text as="h2" variant="bodyMd" fontWeight="medium">
                      {element?.config?.label ||
                        element?.label ||
                        getDisplayLabel()}{" "}
                      {element?.isRequired && (
                        <span className="text-[13px] text-[#8E1F0B] font-[550] leading-5">
                          *
                        </span>
                      )}
                    </Text>
                  </Box>
                )}

                {element?.description && (
                  <Box paddingBlockEnd="200">
                    <Text as="p" variant="bodySm" tone="subdued">
                      {element.description}
                    </Text>
                  </Box>
                )}
              </BlockStack>
            )}

            {element.type === "termsAndConditions" && (
              <div className="pointer-events-none"> {renderContent()}</div>
            )}

            <div
              className={`hidden group-hover:flex ${isSelected && "!flex"} gap-1`}
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="plain"
                icon={DuplicateIcon}
                size="medium"
                disabled={!canDelete || !canDragAndDrop}
                onClick={handleDuplicate}
              />

              <Button
                variant="plain"
                icon={DeleteIcon}
                size="medium"
                tone="critical"
                disabled={!canDelete || !canDragAndDrop}
                onClick={handleDelete}
              />

              <button
                className={`p-1 rounded-lg hover:text-[#4a4a4a] hover:bg-[#0000000d] ${!canDragAndDrop ? "cursor-not-allowed opacity-50" : "cursor-move"}`}
                onMouseEnter={() => {
                  if (canDragAndDrop) {
                    setDraggable(true);
                  }
                }}
                onMouseLeave={() => {
                  setDraggable(false);
                }}
                disabled={!canDragAndDrop}
              >
                <Icon source={DragHandleIcon} tone="inherit" />
              </button>
            </div>
          </InlineStack>

          {element.type !== "termsAndConditions" && (
            <div className="pointer-events-none"> {renderContent()}</div>
          )}
        </div>
      )}
    </Draggable>
  );
};
