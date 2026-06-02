import { Draggable, Droppable } from "@hello-pangea/dnd";
import {
  Bleed,
  BlockStack,
  Box,
  Divider,
  Icon,
  InlineStack,
  Text,
} from "@shopify/polaris";
import {
  AttachmentIcon,
  CheckCircleIcon,
  ClipboardChecklistIcon,
  SelectIcon,
  TargetIcon,
  TextBlockIcon,
  TextIndentIcon,
} from "@shopify/polaris-icons";

const NetTermFormTab = () => {
  const netTermControls = [
    {
      id: "text-response",
      type: "textResponse",
      icon: TextIndentIcon,
      title: "Text response",
    },
    {
      id: "paragraph",
      type: "paragraph",
      icon: TextBlockIcon,
      title: "Paragraph",
    },
    {
      id: "multiple-choice",
      type: "multipleChoice",
      icon: TargetIcon,
      title: "Multiple choice",
    },
    {
      id: "checkbox",
      type: "checkbox",
      icon: CheckCircleIcon,
      title: "Checkbox",
    },
    {
      id: "terms-conditions",
      type: "termAndCondition",
      icon: ClipboardChecklistIcon,
      title: "Terms and Conditions",
    },
    {
      id: "dropdown",
      type: "dropdown",
      icon: SelectIcon,
      title: "Dropdown",
    },
    {
      id: "file-upload",
      type: "fileUpload",
      icon: AttachmentIcon,
      title: "File upload",
    },
  ];

  const getItemStyle = (isDragging: boolean, draggableStyle: any) => ({
    ...draggableStyle,
    ...(isDragging
      ? {
          borderRadius: "6px",
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
        }
      : {}),
  });

  return (
    <div className="sticky top-0 z-[35] px-[1px]">
      <Droppable
        droppableId="netterm_controls"
        type="controls"
        isDropDisabled={true}
      >
        {(provided, snapshot) => (
          <div ref={provided.innerRef} {...provided.droppableProps}>
            <Bleed marginInline="200" marginBlockEnd="400">
              <BlockStack gap="0">
                {netTermControls.map((element, index) => (
                  <div key={index}>
                    <Divider />

                    <Draggable
                      key={element.id}
                      draggableId={element.id}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          style={getItemStyle(
                            snapshot.isDragging,
                            provided.draggableProps.style,
                          )}
                          className="p-3 !cursor-move hover:bg-[#F1F1F1] bg-white"
                        >
                          <InlineStack
                            gap="200"
                            align="start"
                            blockAlign="center"
                            wrap={false}
                          >
                            <Box>
                              <Icon source={element.icon} />
                            </Box>

                            <Text
                              as="span"
                              variant="bodyMd"
                              fontWeight="semibold"
                            >
                              {element.title}
                            </Text>
                          </InlineStack>
                        </div>
                      )}
                    </Draggable>
                  </div>
                ))}
              </BlockStack>
            </Bleed>
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
};

export default NetTermFormTab;
