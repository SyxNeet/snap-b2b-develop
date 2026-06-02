import { Draggable, Droppable } from "@hello-pangea/dnd";
import {
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  ChoiceList,
  Icon,
  InlineStack,
  Link,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  DeleteIcon,
  DragHandleIcon,
  DuplicateIcon,
} from "@shopify/polaris-icons";
import { type DynamicList, type Field } from "@shopify/react-form";
import { useState } from "react";
import { generateUniqueId } from "~/utils/helper";

import "./styles/right-side.css";

import { type Form, type Question } from "~/utils/interfaces/registration";
import { generateRandomString } from "~/domains/net-term/utils";

interface IProps {
  selectedTab: Field<number>;
  questions: DynamicList<Question>;
  editingQuestionId: Field<number | undefined>;
  addQuestion: (question: Question, index?: number) => void;
  ctaButton: Form["ctaButton"];
  formName: Field<string>;
  title: Field<Form["title"]>;
  subTitle?: Field<Form["subTitle"]>;
  setShowCondition: any;
  currentStep?: number;
  template?: string;
  appearanceSettings?: Field<Form["appearanceSettings"]>;
  previosButton?: Field<Form["previosButton"]>;
  nextButton?: Field<Form["nextButton"]>;
  isFormTitleSelected?: boolean;
  onStepChange?: (step: number) => void;
  onFormTitleClick?: () => void;
  isTranslationMode?: boolean; // New prop for translation mode
}

export const RightSide = ({
  selectedTab,
  questions,
  editingQuestionId,
  addQuestion,
  ctaButton,
  formName,
  setShowCondition,
  title,
  subTitle,
  template,
  currentStep,
  appearanceSettings,
  onStepChange,
  previosButton,
  nextButton,
  isFormTitleSelected,
  onFormTitleClick,
  isTranslationMode = false,
}: IProps) => {
  const getListStyle = (isDraggingOver: boolean) =>
    isDraggingOver
      ? {
          outline: "2px dashed #3b82f6",
          backgroundColor: "#eff6ff",
        }
      : {};

  // Get questions for current step if it's multi-step
  const questionsToRender =
    template === "multi-step" && currentStep
      ? questions.value.filter((q) => {
          // If question has no step, only show in step 1
          if (!q.step) {
            return currentStep === 1;
          }
          // If question has step, show in that specific step
          return q.step === currentStep;
        })
      : questions.value;

  const totalSteps =
    template === "multi-step"
      ? Math.max(
          ...questions.value.map((q) => q.step || 0).filter((step) => step > 0),
          1,
        )
      : 1;

  return (
    <BlockStack gap="400">
      {/* =====FORM TITLE===== */}
      <div data-guideline="tab-setup-form-name">
        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <InlineStack gap="200" align="space-between">
              <Text as="h2" variant="headingSm">
                Form name (internal use)
              </Text>

              {!isTranslationMode && (
                <div data-guideline="tab-conditional-rules">
                  <Link onClick={() => setShowCondition(true)}>
                    Create conditional rules
                  </Link>
                </div>
              )}
            </InlineStack>

            <TextField
              label="Form name (internal use)"
              labelHidden
              value={formName.value}
              onChange={formName.onChange}
              autoComplete="off"
              onBlur={() => {
                formName.onChange(formName.value?.trim());
              }}
            />
          </BlockStack>
        </Card>
      </div>

      <div
        className={`p-2 rounded-lg bg-white`}
        style={{
          background:
            appearanceSettings?.value?.backgroundType === "solid"
              ? appearanceSettings?.value?.backgroundColor1
              : `linear-gradient(135deg, ${appearanceSettings?.value?.backgroundColor1}, ${appearanceSettings?.value?.backgroundColor2})`,
        }}
        data-guideline="tab-right-panel"
      >
        <BlockStack gap="300">
          <div
            className={`flex justify-center text-center p-2 rounded-md h-fit w-full cursor-pointer ${
              isFormTitleSelected && editingQuestionId.value === undefined
                ? "bg-[#f1f1f1]"
                : "hover:bg-[#f7f7f7]"
            }`}
            onClick={onFormTitleClick}
          >
            <BlockStack gap="100" align="center">
              <p
                className="text-[14px] font-[650] text-[#303030] leading-normal"
                style={{
                  fontSize: `${appearanceSettings?.value?.fontSize}px`,
                  fontWeight: getFontWeightValue(
                    appearanceSettings?.value?.fontWeight,
                  ),
                  color: appearanceSettings?.value?.headingColor,
                }}
              >
                {title.value}
              </p>
              {subTitle?.value && (
                <p
                  className="text-[14px] font-[450] text-[#616161] leading-normal"
                  style={{
                    fontSize: `${appearanceSettings?.value?.fontSize}px`,
                    // color: appearanceSettings?.value?.subheadingColor,
                  }}
                >
                  {subTitle?.value}
                </p>
              )}
            </BlockStack>
          </div>

          <Droppable droppableId={"form_droppable"} type="controls">
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                style={getListStyle(snapshot.isDraggingOver)}
                {...provided.droppableProps}
                className={`flex flex-wrap gap-x-[4px] gap-y-[0px] w-full rounded-lg`}
              >
                {/* =====FORM PREVIEW===== */}
                {questionsToRender.length === 0 ? (
                  <div className="w-full text-center text-gray-500">
                    <Text as="p" variant="bodyMd" tone="subdued">
                      Drag form elements here to build your form.
                    </Text>
                  </div>
                ) : (
                  questionsToRender.map((question, index) => (
                    <RenderFormQuestion
                      key={index}
                      question={question}
                      index={index}
                      editingQuestionId={editingQuestionId}
                      questions={questions}
                      selectedTab={selectedTab}
                      addQuestion={addQuestion}
                      template={template}
                      currentStep={currentStep}
                      appearanceSettings={appearanceSettings}
                      isTranslationMode={isTranslationMode}
                    />
                  ))
                )}

                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </BlockStack>

        {/* Step navigation UI */}
        <Box paddingBlockStart="400" paddingBlockEnd="200">
          <InlineStack gap="200" align="end">
            {template === "multi-step" && currentStep && (
              <>
                {currentStep > 1 && (
                  <button
                    className="bg-[#ffffff] hover:bg-[#f1f1f1] active:scale-[.99] text-[#303030] px-[12px] py-[4px] rounded-[8px] text-[13px] font-[550] shadow-md"
                    style={{
                      background:
                        appearanceSettings?.value?.secondaryButtonColor,
                    }}
                    onClick={() =>
                      onStepChange && onStepChange(currentStep - 1)
                    }
                  >
                    {previosButton?.value}
                  </button>
                )}
                {currentStep < totalSteps && (
                  <button
                    className="bg-[#303030] hover:bg-[#1f1f1f] active:scale-[.99] text-white px-[12px] py-[4px] rounded-[8px] text-[13px] font-[550] shadow-md"
                    style={{
                      background: appearanceSettings?.value?.primaryButtonColor,
                    }}
                    onClick={() =>
                      onStepChange && onStepChange(currentStep + 1)
                    }
                  >
                    {nextButton?.value}
                  </button>
                )}
              </>
            )}

            {(currentStep === totalSteps || template === "basic") && (
              <button
                className="bg-[#303030] hover:bg-[#1f1f1f] active:scale-[.99] text-white px-[12px] py-[4px] rounded-[8px] text-[13px] font-[550] shadow-md"
                style={{
                  background: appearanceSettings?.value?.primaryButtonColor,
                }}
                onClick={() => {}}
              >
                {ctaButton}
              </button>
            )}
          </InlineStack>
        </Box>
      </div>
    </BlockStack>
  );
};

const RenderFormQuestion = ({
  question,
  index,
  editingQuestionId,
  questions,
  selectedTab,
  addQuestion,
  template,
  currentStep,
  appearanceSettings,
  isTranslationMode = false,
}: {
  question: Question;
  index: number;
  editingQuestionId: Field<number | undefined>;
  questions: DynamicList<Question>;
  selectedTab: Field<number>;
  addQuestion: (question: Question, index?: number) => void;
  template?: string;
  currentStep?: number;
  appearanceSettings?: Field<Form["appearanceSettings"]>;
  isTranslationMode?: boolean;
}) => {
  const { config } = question;
  const [draggable, setDraggable] = useState(false);
  const getItemStyle = (isDragging: boolean, draggableStyle: any) => ({
    ...draggableStyle,
    userSelect: "none",
    ...(isDragging
      ? { outline: "1px dotted #818181", background: "#f1f1f1" }
      : {}),
  });

  let chosenOptions: string[] = [];
  const getOptions = () => {
    return config?.options?.map((option: any) => {
      const id = generateRandomString();
      if(option.highlight) {
        chosenOptions.push(option.value + id);
      }
      return {
        label: option.value,
        value: option.value + id,
      }
    }) || [];
  }

  const optionsCountryStateDefault = (dropType: string) => {
    switch (dropType) {
      case "country":
        return [
          { label: "United States", value: "US" },
          { label: "Canada", value: "CA" },
          { label: "United Kingdom", value: "UK" },
        ];
      case "state":
        return [
          { label: "California", value: "CA" },
          { label: "New York", value: "NY" },
          { label: "Texas", value: "TX" },
        ];
      default:
        return [];
    }
  };

  const renderContent = () => {
    switch (question.type) {
      case "textResponse":
        return (
          <TextField
            label=""
            placeholder={config?.placeholder}
            onChange={() => {}}
            autoComplete="off"
          />
        );

      case "paragraph":
        return (
          <TextField
            label=""
            placeholder={config?.placeholder}
            multiline={+config?.multiline}
            autoComplete="off"
          />
        );

      case "multipleChoice":
        return (
          <div
            style={{
              color: appearanceSettings?.value?.inputFieldColor,
            }}
          >
            <ChoiceList
              title=""
              choices={getOptions()}
              selected={chosenOptions}
              error=""
            />
          </div>
        );

      case "checkbox":
        return (
          <div
            style={{
              color: appearanceSettings?.value?.inputFieldColor,
            }}
          >
            <ChoiceList
              title=""
              allowMultiple
              choices={getOptions()}
              selected={chosenOptions}
            />
          </div>
        );

      case "dropdown":
        const dropType = config?.dropType ?? "custom";

        if (dropType === "custom") {
          return (
            <Select
              label=""
              options={getOptions()}
              value={chosenOptions[0] || ""}
              onChange={() => {}}
            />
          );
        } else {
          // Dropdown country/state
          const options = optionsCountryStateDefault(dropType);
          return <Select label="" options={options} onChange={() => {}} />;
        }

      case "termAndCondition":
        return (
          <Checkbox
            label={
              <span
                dangerouslySetInnerHTML={{ __html: config?.label }}
                style={{
                  fontSize: `${appearanceSettings?.value?.fontSize}px`,
                  color: appearanceSettings?.value?.labelColor,
                  lineHeight: "normal",
                }}
              ></span>
            }
            checked={config?.checkedByDefault}
            onChange={() => {}}
          />
        );

      case "fileUpload":
        return (
          <InlineStack gap="200" blockAlign="center">
            <Button variant="secondary">Choose file</Button>
            <Text as="p" variant="bodyMd" tone="subdued">
              No files selected
            </Text>
          </InlineStack>
        );
    }
  };

  const editing = editingQuestionId.value === question.id;

  // Ensure columnWidth has a default value
  const columnWidth = config?.columnWidth ?? "100";

  const widthClass =
    columnWidth === "33"
      ? "w-[calc((100%-8px)/3)]"
      : columnWidth === "50"
        ? "w-[calc((100%-4px)/2)]"
        : "w-full";

  return (
    <Draggable
      index={index}
      draggableId={`form_draggable_${index}`}
      disableInteractiveElementBlocking
      isDragDisabled={isTranslationMode || !draggable}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`${widthClass} group p-2 flex flex-col cursor-pointer rounded-md h-fit ${editing ? "bg-[#f1f1f1]" : "hover:bg-[#f7f7f7]"}`}
          style={getItemStyle(
            snapshot.isDragging,
            provided.draggableProps.style,
          )}
          onClick={() => {
            editingQuestionId.onChange(question.id);
          }}
        >
          <InlineStack gap="100" align="space-between">
            {question.type === "termAndCondition" ? (
              <div className="pointer-events-none"> {renderContent()}</div>
            ) : (
              <BlockStack>
                {!config?.hideLabel && (
                  <label
                    className={`${!config?.description ? "pb-2" : ""} text-[14px] font-[550] text-[#303030] leading-normal`}
                    style={{
                      fontSize: `${appearanceSettings?.value?.fontSize}px`,
                      fontWeight: getFontWeightValue(
                        appearanceSettings?.value?.fontWeight,
                      ),
                      color: appearanceSettings?.value?.labelColor,
                    }}
                  >
                    {question?.config?.label}{" "}
                    {config?.required && (
                      <span className="text-[13px] text-[#8E1F0B] font-[550] leading-5">
                        *
                      </span>
                    )}
                  </label>
                )}

                {config?.description && (
                  <span
                    className="text-[14px] font-[450] text-[#616161] pb-2 leading-normal"
                    style={{
                      fontSize: `${appearanceSettings?.value?.fontSize}px`,
                      // color: appearanceSettings?.value?.descriptionColor,
                    }}
                  >
                    {config?.description}
                  </span>
                )}
              </BlockStack>
            )}
            <div
              className={`hidden group-hover:flex ${(snapshot.isDragging || editing) && "!flex"} gap-1`}
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="plain"
                icon={DuplicateIcon}
                size="medium"
                disabled={
                  isTranslationMode ||
                  ["email"].includes(question.config?.saveAs) ||
                  (question.type === "dropdown" &&
                    (question.config?.dropType === "country" ||
                      question.config?.dropType === "state"))
                }
                onClick={() => {
                  const newQuestion = { ...question, id: generateUniqueId() };

                  // For multi-step forms, preserve the step and insert at the right position
                  if (template === "multi-step" && currentStep) {
                    // Preserve the step property
                    newQuestion.step = question.step || currentStep;

                    // Find the actual index in the main questions array
                    const actualIndex = questions.value.findIndex(
                      (q) => q.id === question.id,
                    );
                    if (actualIndex !== -1) {
                      // Insert after the current question
                      addQuestion(newQuestion, actualIndex + 1);
                    }
                  } else {
                    // For basic forms, use the current index
                    addQuestion(newQuestion, index);
                  }
                }}
              />
              <Button
                variant="plain"
                icon={DeleteIcon}
                size="medium"
                tone="critical"
                onClick={() => {
                  // For multi-step forms, find the actual index in the main questions array
                  if (template === "multi-step" && currentStep) {
                    const actualIndex = questions.value.findIndex(
                      (q) => q.id === question.id,
                    );
                    if (actualIndex !== -1) {
                      questions.removeItem(actualIndex);
                    }
                  } else {
                    // For basic forms, use the current index
                    questions.removeItem(index);
                  }

                  selectedTab.onChange(0);
                  setTimeout(() => {
                    editingQuestionId.onChange(undefined);
                  }, 0);
                }}
                disabled={isTranslationMode || ["email"].includes(question.config?.saveAs)}
              />

              <button
                className={`p-1 rounded-lg ${
                  isTranslationMode
                    ? "cursor-not-allowed opacity-50"
                    : "hover:text-[#4a4a4a] hover:bg-[#0000000d] cursor-move"
                }`}
                disabled={isTranslationMode}
                onMouseEnter={() => {
                  if (!isTranslationMode) setDraggable(true);
                }}
                onMouseLeave={() => {
                  if (!isTranslationMode) setDraggable(false);
                }}
              >
                <Icon source={DragHandleIcon} tone="inherit" />
              </button>
            </div>
          </InlineStack>
          {question.type !== "termAndCondition" && (
            <div className="pointer-events-none"> {renderContent()}</div>
          )}
        </div>
      )}
    </Draggable>
  );
};

const getFontWeightValue = (weight: string | undefined) => {
  switch (weight) {
    case "regular":
      return "450";
    case "medium":
      return "550";
    case "bold":
      return "650";
    default:
      return "450";
  }
};
