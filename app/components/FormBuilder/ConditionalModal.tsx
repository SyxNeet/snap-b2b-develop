import {
  Bleed,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  IndexTable,
  InlineGrid,
  InlineStack,
  Modal,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { DeleteIcon, EditIcon, PlusCircleIcon } from "@shopify/polaris-icons";
import {
  type DynamicList,
  type Field,
  notEmpty,
  useDynamicList,
  useField,
  useForm,
} from "@shopify/react-form";
import { htmlToText } from "html-to-text";

import { generateUniqueId, truncateText } from "~/utils/helper";
import type { Question, Rule } from "~/utils/interfaces/registration";

const optionConditionsToMatch = [
  { label: "All", value: "all" },
  { label: "Any", value: "any" },
];
const optionDoAction = [
  { label: "Show", value: "show" },
  { label: "Hide", value: "hide" },
];

interface IProps {
  questions: DynamicList<Question>;
  rules: any;
  setShowCondition: any;
}
function ConditionalModal({ questions, rules, setShowCondition }: IProps) {
  const editingRuleId = useField<number | undefined | "new">(undefined);

  if (!editingRuleId.value)
    return (
      <ListRules
        setEditingRuleId={editingRuleId.onChange}
        rules={rules}
        questions={questions.value}
        setShowCondition={setShowCondition}
      />
    );
  else
    return (
      <EditRule
        rule={rules.value?.find((rule: any) => rule.id === editingRuleId.value)}
        questions={questions}
        setEditingRuleId={editingRuleId.onChange}
        rules={rules}
      />
    );
}

function ListRules({
  setEditingRuleId,
  rules,
  questions,
  setShowCondition,
}: {
  setEditingRuleId: any;
  rules: Field<Rule[]>;
  questions: Question[];
  setShowCondition: any;
}) {
  const resourceName = {
    singular: "condition",
    plural: "conditions",
  };

  const rowMarkup = rules.value.map(
    ({ conditions, id, logic, action, targetQuestionId }, index: number) => {
      const conditionsArr = conditions.map(
        ({ questionId, operator, value }, index) => {
          const question = questions.find((q) => q.id === questionId);
          if (!question) return "";
          let operatorText = "";
          switch (operator) {
            case "is":
            case "contain":
              operatorText = operator;
              break;
            case "notIs":
              operatorText = "is not";
              break;

            case "notContain":
              operatorText = "does not contain";
              break;
          }
          return `${htmlToText(question?.config?.label)} ${operatorText} ${question.type === "termAndCondition" ? (value ? "Check" : "Uncheck") : value}`;
        },
      );

      const targetQuestion = questions?.find(
        (question) => question.id === targetQuestionId,
      );

      const title =
        conditionsArr
          .filter((c) => c)
          .join(logic === "all" ? " and " : " or ") +
        ", " +
        action +
        " " +
        htmlToText(targetQuestion?.config?.label);
      return (
        <IndexTable.Row
          id={index.toString()}
          key={index}
          selected={false}
          position={index}
        >
          <IndexTable.Cell>
            <div className="group max-w-[195px] xs:max-w-[370px] sm:max-w-[490px] w-full relative inline-block">
              <Box paddingBlock="150">
                <Text variant="bodyMd" fontWeight="bold" as="p" truncate={true}>
                  {title}
                </Text>
              </Box>

              <p
                className="invisible group-hover:visible max-w-[195px] xs:max-w-[370px] sm:max-w-[490px] w-max line-clamp-2 xs:line-clamp-none bg-[#000000c7] text-white rounded-[6px] text-start px-3 py-1 absolute inset-[auto_auto_27px_0px] block origin-center after:content after:absolute after:border-solid after:border-[5px] after:border-[#000000c7_transparent_transparent_transparent] after:left-[50%] after:bottom-0 after:-translate-x-1/2 after:translate-y-full"
                style={{ whiteSpace: "pre-wrap" }}
              >
                {title}
              </p>
            </div>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <div className="flex w-full justify-end">
              <button
                onClick={() => setEditingRuleId(id)}
                className="p-1 rounded-lg text-[#8A8A8A] hover:text-[#4a4a4a] hover:bg-[#0000000d]"
              >
                <Icon source={EditIcon} tone="inherit" />
              </button>
              <button
                onClick={() => {
                  const newRules = [...rules.value];
                  newRules.splice(index, 1);
                  rules.onChange(newRules);
                }}
                className="p-1 rounded-lg text-[#8E1F0B] hover:bg-[#0000000d]"
              >
                <Icon source={DeleteIcon} tone="inherit" />
              </button>
            </div>
          </IndexTable.Cell>
        </IndexTable.Row>
      );
    },
  );

  return (
    <Modal
      open={true}
      title="Conditional rule"
      onClose={() => setShowCondition(false)}
    >
      <Box padding="400">
        {rules?.value?.length > 0 ? (
          <Card padding="0" roundedAbove="xs">
            <IndexTable
              resourceName={resourceName}
              itemCount={rules?.value?.length}
              selectable={false}
              headings={[
                { title: "Condition" },
                { title: "Action", alignment: "end" },
              ]}
            >
              {rowMarkup}
            </IndexTable>

            <Divider />

            <button
              className="outline-none border-none bg-none px-3 py-4 flex gap-1 w-fit text-[13px] font-[450] leading-5 text-[#005BD3] hover:text-[#003cd3]"
              onClick={() => setEditingRuleId("new")}
            >
              <Box>
                <Icon source={PlusCircleIcon} tone="inherit" />
              </Box>
              Add more rule
            </button>
          </Card>
        ) : (
          <div className="flex flex-col justify-center items-center pt-10 pb-16 px-4">
            <div className="max-w-[226px] max-h-[226px] px-[27px] py-[39px] flex-shrink-0">
              <img
                className="w-full h-full object-cover object-center"
                src="/svg/conditional-empty-state.svg"
                alt="conditional-empty-state"
              />
            </div>

            <div className="flex flex-col gap-4 items-center max-w-[400px] w-full">
              <Text as="p" variant="headingMd">
                There is currently no conditional rule
              </Text>

              <Button variant="primary" onClick={() => setEditingRuleId("new")}>
                Add conditional logic
              </Button>
            </div>
          </div>
        )}
      </Box>
    </Modal>
  );
}

function EditRule({
  rule,
  questions,
  setEditingRuleId,
  rules,
}: {
  rule: Rule | undefined;
  questions: DynamicList<Question>;
  setEditingRuleId: any;
  rules: Field<Rule[]>;
}) {
  const initCondition: any = {
    questionId: undefined,
    operator: undefined,
    value: "",
  };
  const initRule = rule || {
    logic: "all",
    conditions: [initCondition],
    action: "show",
    targetQuestionId: undefined,
  };
  const {
    fields: { logic, action, targetQuestionId },
    dynamicLists: { conditions },
    submit,
  } = useForm({
    fields: {
      logic: useField<Rule["logic"]>(initRule.logic),
      action: useField<Rule["action"]>(initRule.action),
      targetQuestionId: useField<Rule["targetQuestionId"] | undefined>({
        value: initRule.targetQuestionId,
        validates: [notEmpty("Field is required")],
      }),
    },
    dynamicLists: {
      conditions: useDynamicList<Rule["conditions"][number]>(
        {
          list: initRule.conditions,
          validates: {
            questionId: notEmpty("Field is required"),
            operator: notEmpty("Field is required"),
            value: notEmpty("Field is required"),
          },
        },

        () =>
          ({
            questionId: undefined,
            operator: undefined,
            value: "",
          }) as any,
        [questions],
      ),
    },

    onSubmit: async (fieldValues) => {
      const newRule: any = {
        ...fieldValues,
        conditions: conditions.value,
        id: rule?.id || generateUniqueId(),
      };
      let newRules = [...rules.value];
      if (rule?.id) {
        const index = newRules.findIndex((r) => r.id === rule?.id);
        newRules[index] = newRule;
      } else newRules = [newRule, ...rules.value];
      rules.onChange(newRules);
      setEditingRuleId(undefined);
      return { status: "success" };
    },
  });

  return (
    <Modal
      open={true}
      onClose={() => {
        setEditingRuleId(undefined);
      }}
      title={rule ? "Edit rule" : "Create rule"}
      primaryAction={{
        content: "Save rule",
        onAction: submit,
      }}
      secondaryActions={[
        {
          content: "Cancel",
          onAction: () => setEditingRuleId(undefined),
        },
      ]}
    >
      <div className="bg-[#F1F1F1] p-4 flex flex-col gap-4">
        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <Text as="h3" variant="headingSm">
              Conditions
            </Text>

            <InlineStack gap="200" blockAlign="center">
              <Text as="p" variant="bodyMd">
                Conditions to match
              </Text>
              <Box minWidth="60px">
                <Select
                  label=""
                  options={optionConditionsToMatch}
                  value={logic.value}
                  onChange={logic.onChange as any}
                />
              </Box>
            </InlineStack>

            <Bleed marginInline="400">
              <Divider />
            </Bleed>

            {conditions.fields.map((condition, index) => {
              const { questionId, operator, value } = condition;
              const question = questions.value.find(
                (i) => i.id === questionId.value,
              );
              const isTextQuestion =
                question?.type === "paragraph" ||
                question?.type === "textResponse";

              let operatorOptions: any = [];
              if (question) {
                if (isTextQuestion)
                  operatorOptions = [
                    {
                      label: "contains",
                      value: "contain",
                    },
                    {
                      label: "does not contains",
                      value: "notContain",
                    },
                  ];
                else
                  operatorOptions = [
                    {
                      label: "Is",
                      value: "is",
                    },
                    {
                      label: "Is not",
                      value: "notIs",
                    },
                  ];
              }

              return (
                <InlineGrid
                  key={index}
                  gap="300"
                  columns={{
                    sm: "1fr 1fr 1fr 28px",
                    md: "210px 140px 1fr 28px",
                  }}
                  alignItems="start"
                >
                  <Box minWidth="150px">
                    <Select
                      label=""
                      options={questions.value.map((q) => ({
                        label: truncateText(htmlToText(q.config?.label), 30),
                        value: q.id?.toString(),
                      }))}
                      value={questionId.value?.toString()}
                      placeholder="Select a filter"
                      onChange={(val) => {
                        questionId.onChange(+val);
                        operator.onChange(undefined as any);
                        value.onChange("");
                      }}
                      error={questionId?.error}
                    />
                  </Box>
                  <Box minWidth="120px">
                    <Select
                      label=""
                      options={operatorOptions}
                      placeholder="Select condition"
                      onChange={operator.onChange as any}
                      value={operator.value}
                      error={operator.error}
                    />
                  </Box>
                  {isTextQuestion ? (
                    <Box minWidth="120px">
                      <TextField
                        autoComplete="false"
                        label=""
                        value={value.value}
                        onChange={value.onChange}
                        error={value.error}
                      />
                    </Box>
                  ) : question?.type === "termAndCondition" ? (
                    <Box minWidth="120px">
                      <Select
                        disabled={!question}
                        label=""
                        options={[
                          {
                            value: "true",
                            label: "Check",
                          },
                          {
                            value: "false",
                            label: "Uncheck",
                          },
                        ]}
                        placeholder="Select option"
                        value={value.value.toString()}
                        onChange={(v) => value.onChange(v === "true")}
                        error={value.error}
                      />
                    </Box>
                  ) : (
                    <Box minWidth="120px">
                      <Select
                        disabled={!question}
                        label=""
                        options={question?.config?.options?.map(
                          (o: any) => o?.value,
                        )}
                        placeholder="Select option"
                        value={value.value}
                        onChange={value.onChange}
                        error={value.error}
                      />
                    </Box>
                  )}

                  <div className="flex flex-nowrap justify-end">
                    {/* <button className="p-1 rounded-lg text-[#8A8A8A] hover:text-[#4a4a4a] hover:bg-[#0000000d]">
                    <Icon source={PlusCircleIcon} tone="inherit" />
                  </button> */}

                    {conditions?.value?.length > 1 && (
                      <button
                        className="p-1 rounded-lg text-[#8E1F0B] hover:bg-[#0000000d]"
                        onClick={() => {
                          conditions.removeItem(index);
                        }}
                      >
                        <Icon source={DeleteIcon} tone="inherit" />
                      </button>
                    )}
                  </div>
                </InlineGrid>
              );
            })}

            {conditions.value[conditions.value.length - 1]?.questionId && (
              <>
                <Bleed marginInline="400">
                  <Divider />
                </Bleed>
                <button
                  onClick={conditions.addItem}
                  className="outline-none border-none bg-none px-2 flex gap-1 w-fit text-[13px] font-[450] leading-5 text-[#005BD3] hover:text-[#003cd3]"
                >
                  <Box>
                    <Icon source={PlusCircleIcon} tone="inherit" />
                  </Box>
                  Add condition
                </button>
              </>
            )}
          </BlockStack>
        </Card>

        <Card roundedAbove="xs">
          <BlockStack gap="400">
            <Text as="p" variant="headingSm">
              Do these action
            </Text>

            <InlineGrid gap="300" columns={{ xs: "1fr 1fr" }}>
              <Select
                label=""
                options={optionDoAction}
                value={action.value}
                onChange={action.onChange as any}
              />
              <Select
                label=""
                options={questions.value?.map((q) => ({
                  label: truncateText(htmlToText(q.config?.label), 30),
                  value: q.id?.toString(),
                }))}
                placeholder="Select question"
                value={targetQuestionId.value?.toString()}
                onChange={(value) => {
                  targetQuestionId.onChange(+value);
                }}
                error={targetQuestionId?.error}
              />
            </InlineGrid>
          </BlockStack>
        </Card>
      </div>
    </Modal>
  );
}
export default ConditionalModal;
