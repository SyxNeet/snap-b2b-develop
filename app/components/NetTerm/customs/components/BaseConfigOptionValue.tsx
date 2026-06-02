import {
  DragDropContext,
  Draggable,
  Droppable,
  DropResult,
} from "@hello-pangea/dnd";
import {
  BlockStack,
  Box,
  Button,
  Icon,
  InlineStack,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  DeleteIcon,
  DragHandleIcon,
  PlusCircleIcon,
} from "@shopify/polaris-icons";
import { Knob } from "../../../common/Knob/Knob";

interface BaseConfigOptionValueProps {
  selectedElement: any;
  onUpdate: (element: any) => void;
  isToggle?: boolean;
  title?: string;
  addButtonText?: string;
  isTranslationMode?: boolean;
  currentLanguageData?: any;
}

const BaseConfigOptionValue = ({
  selectedElement,
  onUpdate,
  isToggle = true,
  title = "Option values",
  addButtonText = "Add option value",
  isTranslationMode = false,
  currentLanguageData,
}: BaseConfigOptionValueProps) => {
  // Use translated options if available in translation mode
  const options = isTranslationMode && currentLanguageData
    ? (currentLanguageData.formFields?.find((field: any) => field.id === selectedElement.id)?.options || selectedElement.options || [
        { value: "Option 1", isDefaultSelected: true },
        { value: "Option 2", isDefaultSelected: false },
        { value: "Option 3", isDefaultSelected: false },
      ])
    : (selectedElement.options || [
        { value: "Option 1", isDefaultSelected: true },
        { value: "Option 2", isDefaultSelected: false },
        { value: "Option 3", isDefaultSelected: false },
      ]);

  const handleAddOption = () => {
    const newOption = {
      value: `Option ${options.length + 1}`,
      isDefaultSelected: false,
    };
    onUpdate({
      ...selectedElement,
      options: [...options, newOption],
    });
  };

  const handleUpdateOption = (
    index: number,
    field: "label" | "value" | "isDefaultSelected",
    value: string | boolean,
  ) => {
    const updatedOptions = [...options];

    if (
      field === "isDefaultSelected" &&
      selectedElement.type === "multipleChoice" &&
      value === true
    ) {
      // For multiple choice, unselect all other options when one is selected
      updatedOptions.forEach((option, i) => {
        updatedOptions[i] = {
          ...option,
          isDefaultSelected: i === index,
        };
      });
    } else {
      updatedOptions[index] = {
        ...updatedOptions[index],
        [field]: value,
      };
    }

    onUpdate({
      ...selectedElement,
      options: updatedOptions,
    });
  };

  const handleDeleteOption = (index: number) => {
    const updatedOptions = options.filter((_: any, i: number) => i !== index);
    onUpdate({
      ...selectedElement,
      options: updatedOptions,
    });
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    const items = Array.from(options);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    onUpdate({
      ...selectedElement,
      options: items,
    });
  };

  return (
    <BlockStack gap="300">
      <Text as="p" variant="bodyMd">
        {title}
      </Text>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="options">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef}>
              <BlockStack gap="300">
                {options.map((option: any, index: number) => (
                  <Draggable
                    key={index}
                    draggableId={`option-${index}`}
                    index={index}
                    isDragDisabled={isTranslationMode} // Disable dragging in translation mode
                  >
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        style={{
                          ...provided.draggableProps.style,
                          opacity: snapshot.isDragging ? 0.8 : 1,
                        }}
                      >
                        <InlineStack
                          gap="200"
                          align="space-between"
                          blockAlign="center"
                          wrap={false}
                        >
                          <InlineStack
                            gap="200"
                            align="start"
                            blockAlign="center"
                            wrap={false}
                          >
                            <div
                              {...provided.dragHandleProps}
                              className={`text-[#8A8A8A] hover:text-[#4a4a4a] ${isTranslationMode ? 'cursor-not-allowed opacity-50' : 'cursor-move'}`}
                            >
                              <Icon source={DragHandleIcon} tone="inherit" />
                            </div>

                            <Box width="100%">
                              <TextField
                                label=""
                                value={isTranslationMode ? option.label : option.value}

                                onChange={(value) =>
                                  handleUpdateOption(index,isTranslationMode ? "label" : "value", value)
                                }
                                autoComplete="off"
                                disabled={false} // Allow editing option content in translation mode
                              />
                            </Box>

                            {isToggle && (
                              <Knob
                                ariaLabel={`Default option ${index + 1}`}
                                selected={option.isDefaultSelected}
                                onClick={() =>
                                  handleUpdateOption(
                                    index,
                                    "isDefaultSelected",
                                    !option.isDefaultSelected,
                                  )
                                }
                                disabled={isTranslationMode} // Disable default option toggle in translation mode
                              />
                            )}
                          </InlineStack>

                          <Button
                            icon={DeleteIcon}
                            variant="plain"
                            tone="critical"
                            disabled={isTranslationMode} // Disable option deletion in translation mode
                            onClick={() => handleDeleteOption(index)}
                          />
                        </InlineStack>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </BlockStack>
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <button
        onClick={handleAddOption}
        disabled={isTranslationMode} // Disable adding options in translation mode
        className={`outline-none border-none bg-none px-2 flex gap-1 w-fit text-[13px] font-[450] leading-5 ${isTranslationMode ? 'text-[#8A8A8A] cursor-not-allowed' : 'text-[#005BD3] hover:text-[#003cd3]'}`}
      >
        <Box>
          <Icon source={PlusCircleIcon} tone="inherit" />
        </Box>
        {addButtonText}
      </button>
    </BlockStack>
  );
};

export default BaseConfigOptionValue;
