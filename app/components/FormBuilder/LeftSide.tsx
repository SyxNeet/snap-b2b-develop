import {
  BlockStack,
  Box,
  Divider,
  Icon,
  InlineStack,
  type TabProps,
  Tabs,
  Text,
} from "@shopify/polaris";
import {
  CheckCircleIcon,
  ClipboardChecklistIcon,
  SelectIcon,
  TargetIcon,
  TextBlockIcon,
  TextIndentIcon,
  AttachmentIcon,
} from "@shopify/polaris-icons";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { type DynamicList, type Field } from "@shopify/react-form";

import type { Form, Control, Question } from "~/utils/interfaces/registration";
import { CustomTab } from "./CustomTab";
import SettingTab from "./SettingTab";
import { AppearanceTab } from "./AppearanceTab";

import "./styles/left-side.css";

const controls: Control[] = [
  {
    type: "textResponse",
    icon: TextIndentIcon,
    title: "Text response",
  },
  {
    type: "paragraph",
    icon: TextBlockIcon,
    title: "Paragraph",
  },
  {
    type: "multipleChoice",
    icon: TargetIcon,
    title: "Multiple choice",
  },
  {
    type: "checkbox",
    icon: CheckCircleIcon,
    title: "Checkbox",
  },
  {
    type: "termAndCondition",
    icon: ClipboardChecklistIcon,
    title: "Terms and Conditions",
  },
  {
    type: "dropdown",
    icon: SelectIcon,
    title: "Dropdown",
  },
  {
    type: "fileUpload",
    icon: AttachmentIcon,
    title: "File upload",
  },
];

export const tabs: TabProps[] = [
  {
    id: "all-element",
    content: "Element",
    accessibilityLabel: "All element",
    panelID: "all-element-content",
  },
  {
    id: "all-settings",
    content: "Settings",
    panelID: "all-settings-content",
  },
  {
    id: "all-appearance",
    content: "Appearance",
    panelID: "all-appearance-content",
  },
];

interface IProps {
  selectedTab: Field<number>;
  editingQuestionId: Field<number | undefined>;
  questions: DynamicList<Question>;
  title: Field<Form["title"]>;
  subTitle?: Field<Form["subTitle"]>;
  settings: {
    status: Field<boolean>;
    formName: Field<string>;
    ctaButton: Field<string>;
    previosButton?: Field<Form["previosButton"]>;
    nextButton?: Field<Form["nextButton"]>;
    handle: Field<string>;
    approval: Field<"auto" | "manual">;
    exemptTax: Field<"yes" | "no">;
    submitMessage: Field<string>;
    customerTag: Field<string>;
    autoTag: Field<boolean>;
  };
  appearanceSettings?: Field<Form["appearanceSettings"]>;
  formId: number;
  shop: string;
  template?: string;
  isFormTitleSelected?: boolean;
  setIsFormTitleSelected?: (value: boolean) => void;
  isTranslationMode?: boolean; // New prop to indicate translation mode
}

const getItemStyle = (isDragging: boolean, draggableStyle: any) => ({
  ...draggableStyle,
  ...(isDragging
    ? {
        // css when dragging here
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }
    : {}),
});

export const LeftSide = ({
  selectedTab,
  editingQuestionId,
  questions,
  settings,
  appearanceSettings,
  formId,
  shop,
  template,
  title,
  subTitle,
  isFormTitleSelected,
  setIsFormTitleSelected,
  isTranslationMode = false,
}: IProps) => {
  // Helper function to get current tab ID based on translation mode
  const getCurrentTabId = () => {
    if (isTranslationMode) {
      // In translation mode, both Element and Appearance tabs are filtered out
      // Only Settings tab is available
      return "all-settings";
    } else {
      return tabs[selectedTab.value]?.id || "all-element";
    }
  };

  const currentTabId = getCurrentTabId();

  return (
    <div className="sticky top-0 z-[30]" data-guideline="tab-left-panel">
      <Droppable
        droppableId="controls_droppable"
        type="controls"
        isDropDisabled={true}
      >
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="rounded-lg bg-white shadow"
            // style={getListStyle(snapshot.isDraggingOver)}
          >
            {/* =====TAB MENU===== */}
            {editingQuestionId.value || isFormTitleSelected ? (
              <div data-guideline="tab-customs">
                <CustomTab
                  title={title}
                  subTitle={subTitle}
                  editingQuestionId={editingQuestionId}
                  questions={questions}
                  isFormTitleSelected={isFormTitleSelected}
                  setIsFormTitleSelected={setIsFormTitleSelected}
                  isTranslationMode={isTranslationMode}
                />
              </div>
            ) : (
              <Tabs
                tabs={isTranslationMode ? tabs.filter(tab => tab.id !== "all-element" && tab.id !== "all-appearance") : tabs}
                selected={
                  isTranslationMode
                    ? 0 // Always show Settings tab (only available tab in translation mode)
                    : selectedTab.value
                }
                onSelect={(index: number) => {
                  if (isTranslationMode) {
                    // In translation mode: only Settings tab available, so always set to 1 (Settings)
                    selectedTab.onChange(1);
                  } else {
                    selectedTab.onChange(index);
                  }
                }}
              >
                {/* Debug info */}
                {/* {process.env.NODE_ENV === 'development' && (
                  <div style={{fontSize: '10px', color: 'red', padding: '5px'}}>
                    Debug: isTranslationMode={isTranslationMode.toString()}, selectedTab={selectedTab.value}, currentTabId={currentTabId}
                  </div>
                )} */}

                {currentTabId === "all-element" && (
                  <div
                    className="rounded-b-[8px] overflow-hidden"
                    data-guideline="tab-element"
                  >
                    <BlockStack>
                      {controls.map((item, index) => (
                        <div key={index}>
                          <Divider />
                          <Draggable
                            key={`control_draggable_${item.type}`}
                            draggableId={item.type}
                            index={index}
                            isDragDisabled={isTranslationMode} // Disable drag in translation mode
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
                                className={`p-3 ${
                                  isTranslationMode
                                    ? "!cursor-not-allowed opacity-50 bg-gray-100"
                                    : "!cursor-move hover:bg-[#F1F1F1] bg-white"
                                }`}
                              >
                                <InlineStack
                                  gap="200"
                                  blockAlign="start"
                                  align="start"
                                >
                                  <Box>
                                    <Icon source={item.icon} tone="base" />
                                  </Box>
                                  <Text
                                    as="h3"
                                    variant="bodyMd"
                                    fontWeight="semibold"
                                  >
                                    <span>{item.title}</span>
                                  </Text>
                                </InlineStack>
                              </div>
                            )}
                          </Draggable>
                        </div>
                      ))}
                    </BlockStack>
                  </div>
                )}

                {currentTabId === "all-settings" && (
                  <div data-guideline="tab-settings">
                    <SettingTab
                      settings={settings}
                      formId={formId}
                      shop={shop}
                      template={template}
                      isTranslationMode={isTranslationMode}
                    />
                  </div>
                )}

                {currentTabId === "all-appearance" && (
                  <div data-guideline="tab-appearance">
                    <AppearanceTab appearanceSettings={appearanceSettings} />
                  </div>
                )}
              </Tabs>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
};
