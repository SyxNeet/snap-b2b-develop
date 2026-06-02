import { Badge, BlockStack, Text } from "@shopify/polaris";

type Condition = {
  type: string;
  field: string;
  operator: string;
  value: string;
};

type Action = {
  actionType: string;
  tagsInput: string;
  autoSchedule: boolean;
  scheduleType?: string;
  afterNumber?: string;
  afterUnit?: string;
  scheduleDate?: string;
  autoAction?: string;
  newTag?: string;
};

type Props = {
  eventStart: string;
  combination: string;
  conditions: Condition[];
  actions: Action[];
};

function WorkflowDetail({
  eventStart,
  combination,
  conditions,
  actions,
}: Props) {
  // Helper function to format event names
  const formatEventName = (event: string) => {
    const eventMap: { [key: string]: string } = {
      customer_created: "customer is created",
      order_created: "order is created",
      order_paid: "order is paid",
      order_fulfilled: "order is fulfilled",
      order_canceled: "order is canceled",
    };
    return eventMap[event] || event.replace("_", " ");
  };

  // Helper function to format field names
  const formatFieldName = (field: string) => {
    const fieldMap: { [key: string]: string } = {
      display_name: "Display Name",
      email: "Email",
      customer_tags: "Customer Tags",
      order_items: "Order Items",
      total_spent: "Total Spent",
      city: "City",
      country: "Country",
      province: "Province",
      postcode: "Postcode",
      product_name: "Product Name",
      sku: "SKU",
      order_quantity: "Order Quantity",
      order_amount: "Order Amount",
    };
    return fieldMap[field] || field.replace("_", " ");
  };

  // Helper function to format operator names
  const formatOperatorName = (operator: string) => {
    const operatorMap: { [key: string]: string } = {
      contains: "contains",
      does_not_contains: "does not contain",
      is_equal_to: "is equal to",
      is_not_equal_to: "is not equal to",
      greater_than: "is greater than",
      less_than: "is less than",
      equal_to: "equals",
      not_equal_to: "does not equal",
    };
    return operatorMap[operator] || operator.replace("_", " ");
  };

  // Helper function to format action type names
  const formatActionType = (actionType: string) => {
    const actionMap: { [key: string]: string } = {
      add_customer_tag: "Add customer tag",
      remove_customer_tag: "Remove customer tag",
      add_customer_note: "Add customer note",
      add_order_note: "Add order note",
      add_order_tag: "Add order tag",
      remove_order_tag: "Remove order tag",
    };
    return actionMap[actionType] || actionType.replace("_", " ");
  };

  // Helper function to format condition description
  const formatConditionDescription = (condition: Condition, index: number) => {
    const fieldName = formatFieldName(condition.field);
    const operatorName = formatOperatorName(condition.operator);
    const value = condition.value || "(value)";

    return (
      <span key={index}>
        {index > 0 && <Text as="span"> {combination.toLowerCase()} </Text>}
        <Text as="span" fontWeight="semibold">
          {fieldName}
        </Text>{" "}
        {operatorName}{" "}
        <Text as="span" fontWeight="semibold">
          {value}
        </Text>
      </span>
    );
  };

  // Helper function to format action description
  const formatActionDescription = (action: Action, index: number) => {
    const actionTypeName = formatActionType(action.actionType);
    const tags = action.tagsInput
      ? action.tagsInput
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag)
      : [];

    if (action.actionType.includes("note")) {
      return (
        <div key={index}>
          <Text as="p" variant="bodyMd">
            <Text as="span" fontWeight="semibold">
              {actionTypeName}
            </Text>
            : {action.tagsInput || "(note content)"}
          </Text>
        </div>
      );
    }

    return (
      <div key={index}>
        <Text as="p" variant="bodyMd">
          <Text as="span" fontWeight="semibold">
            {tags.length > 1
              ? actionTypeName.replace("tag", "tags")
              : actionTypeName}
          </Text>
          :{" "}
          {tags.length > 0 &&
            tags.map((tag, tagIndex) => <Badge key={tagIndex}>{tag}</Badge>)}
        </Text>
        {action.actionType === "add_customer_tag" && action.autoSchedule && (
          <Text as="p" variant="bodyMd">
            <Text as="span" fontWeight="semibold">
              Scheduled
            </Text>
            : {formatScheduleDescription(action)}
          </Text>
        )}
      </div>
    );
  };

  // Helper function to format schedule description
  const formatScheduleDescription = (action: Action) => {
    const renderBadges = (value?: string) => {
      const items = value
        ? value
            .split(",")
            .map((v) => v.trim())
            .filter((v) => v)
        : [];
      if (items.length === 0) return null;
      return (
        <>
          {items.map((item, idx) => (
            <Badge key={idx}>{item}</Badge>
          ))}
        </>
      );
    };

    if (
      action.scheduleType === "number" &&
      action.afterNumber &&
      action.afterUnit
    ) {
      const baseText = `After ${action.afterNumber} ${action.afterUnit.toLowerCase()}`;
      if (action.autoAction) {
        const actionText = `, `;
        const isUpdateTo = action.autoAction === "Update to";

        // Get tag count for pluralization
        const tagCount = isUpdateTo
          ? action.newTag
            ? action.newTag.split(",").filter((t) => t.trim()).length
            : 0
          : action.tagsInput
            ? action.tagsInput.split(",").filter((t) => t.trim()).length
            : 0;

        const labelText = isUpdateTo
          ? tagCount > 1
            ? " new tags: "
            : " new tag: "
          : tagCount > 1
            ? " tags: "
            : " tag: ";

        if (action.newTag || action.tagsInput) {
          return (
            <>
              {baseText}
              {actionText}
              <Text as="span" fontWeight="semibold">
                {action.autoAction.toLowerCase()}
              </Text>
              {labelText}
              {isUpdateTo
                ? renderBadges(action.newTag)
                : renderBadges(action.tagsInput)}
            </>
          );
        }
        return (
          <>
            {baseText}
            {actionText}
            <Text as="span" fontWeight="semibold">
              {action.autoAction.toLowerCase()}
            </Text>
          </>
        );
      }
      return baseText;
    } else if (action.scheduleType === "date" && action.scheduleDate) {
      const baseText = `On ${action.scheduleDate}`;
      if (action.autoAction) {
        const actionText = `, `;
        const isUpdateTo = action.autoAction === "Update to";

        // Get tag count for pluralization
        const tagCount = isUpdateTo
          ? action.newTag
            ? action.newTag.split(",").filter((t) => t.trim()).length
            : 0
          : action.tagsInput
            ? action.tagsInput.split(",").filter((t) => t.trim()).length
            : 0;

        const labelText = isUpdateTo
          ? tagCount > 1
            ? " new tags: "
            : " new tag: "
          : tagCount > 1
            ? " tags: "
            : " tag: ";

        if (action.newTag || action.tagsInput) {
          return (
            <>
              {baseText}
              {actionText}
              <Text as="span" fontWeight="semibold">
                {action.autoAction.toLowerCase()}
              </Text>
              {labelText}
              {isUpdateTo
                ? renderBadges(action.newTag)
                : renderBadges(action.tagsInput)}
            </>
          );
        }
        return (
          <>
            {baseText}
            {actionText}
            <Text as="span" fontWeight="semibold">
              {action.autoAction.toLowerCase()}
            </Text>
          </>
        );
      }
      return baseText;
    }
    return "";
  };

  return (
    <BlockStack gap="300">
      <BlockStack>
        <Text as="h3" variant="headingMd">
          When
        </Text>
        <Text as="p" variant="bodyMd">
          {eventStart.startsWith("customer") ? "A" : "An"}{" "}
          <Text as="span" fontWeight="semibold">
            {formatEventName(eventStart)}
          </Text>
        </Text>
      </BlockStack>

      <BlockStack>
        <Text as="h3" variant="headingMd">
          Check if
        </Text>
        <Text as="p" variant="bodyMd">
          {conditions.map((condition, index) =>
            formatConditionDescription(condition, index),
          )}
        </Text>
      </BlockStack>

      <BlockStack>
        <Text as="h3" variant="headingMd">
          Then
        </Text>
        <BlockStack gap="200">
          {actions.map((action, index) =>
            formatActionDescription(action, index),
          )}
        </BlockStack>
      </BlockStack>
    </BlockStack>
  );
}

export default WorkflowDetail;
