import prisma from "~/services/db.server";
import { unauthenticated } from "~/services/shopify.server";
import type { AutoTagRule } from "./types";

export async function handleActionAddCustomerTag(
  action: any,
  shop: string,
  customerId: string,
) {
  const { newTag, tagsInput, autoAction, autoSchedule, actionType } = action;

  const { admin } = await unauthenticated.admin(shop);

  const tagList = tagsInput.split(",");

  await admin.graphql(
    `mutation addCustomerTags($customerId: ID!, $tags: [String!]!) {
    tagsAdd(id: $customerId, tags: $tags) {
      node {
        id
      }
      userErrors {
        message
      }
    }
  }`,
    {
      variables: {
        customerId: "gid://shopify/Customer/" + customerId,
        tags: tagList,
      },
    },
  );

  if (autoSchedule) {
    await prisma.autoTagRuleActionJob.create({
      data: {
        shop: shop,
        resourceId: "gid://shopify/Customer/" + customerId,
        status: "pending",
        actionType: actionType,
        actionValue: tagsInput,
        scheduleActionType: autoAction,
        scheduleActionValue: newTag,
        runAt: calculateRunAt(action),
      },
    });
  }
}

export async function handleActionRemoveCustomerTag(
  action: any,
  shop: string,
  customerId: string,
) {
  const { tagsInput, autoSchedule, scheduleType } = action;

  const { admin } = await unauthenticated.admin(shop);

  const tagList = tagsInput.split(",");

  await admin.graphql(
    `mutation removeCustomerTags($customerId: ID!, $tags: [String!]!) {
      tagsRemove(id: $customerId, tags: $tags) {
        node {
          id
        }
        userErrors {
          message
        }
      }
    }`,
    {
      variables: {
        customerId: "gid://shopify/Customer/" + customerId,
        tags: tagList,
      },
    },
  );

  if (autoSchedule) {
    if (scheduleType === "number") {
      // TODO
    } else if (scheduleType === "date") {
      // TODO
    }
  }
}

export async function handleActionAddCustomerNote(
  action: any,
  shop: string,
  customerId: string,
) {
  const { newTag, tagsInput, autoAction, autoSchedule, actionType } = action;

  const { admin } = await unauthenticated.admin(shop);
  const customerNoteResponse = await admin.graphql(
    `query GetCustomerNote($id: ID!) {
    customer(id: $id) {
      note
    }
  }`,
    {
      variables: {
        id: "gid://shopify/Customer/" + customerId,
      },
    },
  );

  const customerNoteData = await customerNoteResponse.json();
  const customerNote = customerNoteData.data.customer.note;

  await admin.graphql(
    `mutation updateCustomerNote($customerId: ID!, $note: String!) {
      customerUpdate(input: {id: $customerId, note: $note}) {
        customer {
          id
          note
        }
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        customerId: "gid://shopify/Customer/" + customerId,
        note: customerNote ? customerNote + "\n" + tagsInput : tagsInput,
      },
    },
  );

  if (autoSchedule) {
    await prisma.autoTagRuleActionJob.create({
      data: {
        shop: shop,
        resourceId: "gid://shopify/Customer/" + customerId,
        status: "pending",
        actionType: actionType,
        actionValue: tagsInput,
        scheduleActionType: autoAction,
        scheduleActionValue: newTag,
        runAt: calculateRunAt(action),
      },
    });
  }
}

export async function handleActionAddOrderNote(
  action: any,
  shop: string,
  orderId: string,
) {
  const { tagsInput, autoSchedule, actionType, autoAction, newTag } = action;

  const { admin } = await unauthenticated.admin(shop);

  const orderNoteResponse = await admin.graphql(
    `query GetOrderNote($id: ID!) {
    order(id: $id) {
      note
    }
  }`,
    {
      variables: {
        id: "gid://shopify/Order/" + orderId,
      },
    },
  );
  const orderNoteData = await orderNoteResponse.json();
  const orderNote = orderNoteData.data.order.note;

  await admin.graphql(
    `mutation updateOrderNote($id: ID!, $note: String!) {
      orderUpdate(input: {id: $id, note: $note}) {
        order {
          id
          note
        }
        userErrors {
          field
          message
        }
      }
    }`,
    {
      variables: {
        id: "gid://shopify/Order/" + orderId,
        note: orderNote ? orderNote + "\n" + tagsInput : tagsInput,
      },
    },
  );

  if (autoSchedule) {
    await prisma.autoTagRuleActionJob.create({
      data: {
        shop: shop,
        resourceId: "gid://shopify/Order/" + orderId,
        status: "pending",
        actionType: actionType,
        actionValue: tagsInput,
        scheduleActionType: autoAction,
        scheduleActionValue: newTag,
        runAt: calculateRunAt(action),
      },
    });
  }
}

export async function handleActionAddOrderTags(
  action: any,
  shop: string,
  orderId: string,
) {
  const { tagsInput, autoSchedule, actionType, autoAction, newTag } = action;

  const { admin } = await unauthenticated.admin(shop);

  await admin.graphql(
    `mutation addOrderTags($id: ID!, $tags: [String!]!) {
      tagsAdd(id: $id, tags: $tags) {
        node {
          id
        }
        userErrors {
          message
        }
      }
    }`,
    {
      variables: {
        id: "gid://shopify/Order/" + orderId,
        tags: tagsInput.split(","),
      },
    },
  );

  if (autoSchedule) {
    await prisma.autoTagRuleActionJob.create({
      data: {
        shop: shop,
        resourceId: "gid://shopify/Order/" + orderId,
        status: "pending",
        actionType: actionType,
        actionValue: tagsInput,
        scheduleActionType: autoAction,
        scheduleActionValue: newTag,
        runAt: calculateRunAt(action),
      },
    });
  }
}

export async function handleActionRemoveOrderTags(
  action: any,
  shop: string,
  orderId: string,
) {
  console.log("🚀 ~ handleActionRemoveOrderTags ~ orderId:", orderId);
  const { tagsInput } = action;

  const { admin } = await unauthenticated.admin(shop);

  const tagsInputUpper = tagsInput.toUpperCase();
  const tagsInputUpperArray = tagsInputUpper.split(",");
  const tagsInputLower = tagsInput.toLowerCase();
  const tagsInputLowerArray = tagsInputLower.split(",");

  await Promise.all([
    admin.graphql(
      `mutation removeOrderTags($id: ID!, $tags: [String!]!) {
      tagsRemove(id: $id, tags: $tags) {
        node {
          id
        }
        userErrors {
          message
        }
      }
    }`,
      {
        variables: {
          id: "gid://shopify/Order/" + orderId,
          tags: tagsInputUpperArray,
        },
      },
    ),
    admin.graphql(
      `mutation removeOrderTags($id: ID!, $tags: [String!]!) {
        tagsRemove(id: $id, tags: $tags) {
          node {
            id
          }
          userErrors {
            message
          }
        }
      }`,
      {
        variables: {
          id: "gid://shopify/Order/" + orderId,
          tags: tagsInputLowerArray,
        },
      },
    ),
  ]);
}

export function isAutoTagRuleMatchCondition(
  autoTagRule: AutoTagRule,
  context: any,
) {
  if (
    !autoTagRule ||
    !Array.isArray(autoTagRule.conditions) ||
    autoTagRule.conditions.length === 0
  ) {
    return false;
  }

  const { conditions: conditionList, combination } = autoTagRule;

  // Helper function to check individual condition
  function checkCondition(condition: AutoTagRule["conditions"][number]) {
    const { type, field, operator, value } = condition;

    // Get the actual value from context based on condition type and field
    let contextValue: any;

    switch (type) {
      case "default_field":
        if (field === "display_name") {
          contextValue = `${context?.first_name || ""} ${
            context?.last_name || ""
          }`.trim();
        } else if (field === "email") {
          contextValue = context?.email || "";
        }
        break;

      case "customer_account":
        if (field === "display_name") {
          contextValue =
            `${context?.customer?.first_name || ""} ${context?.customer?.last_name || ""}`.trim();
        } else if (field === "email") {
          contextValue = context?.customer?.email || "";
        } else if (field === "order_items") {
          contextValue =
            context?.line_items?.map((item: any) => item.title) || [];
        } else if (field === "total_spent") {
          contextValue = context?.total_price ?? 0;
        }
        break;

      case "customer_shipping_address": {
        if (field === "city") {
          contextValue = context?.shipping_address?.city ?? "";
        } else if (field === "country") {
          contextValue = context?.shipping_address?.country || "";
        } else if (field === "province") {
          contextValue = context.shipping_address?.province || "";
        } else if (field === "postcode") {
          contextValue = context.shipping_address?.zip || "";
        }
        break;
      }
      case "customer_billing_address":
        // For customer context, billing address might be the same as default address
        const billingAddress = context.billing_address;
        if (field === "city") {
          contextValue = billingAddress?.city || "";
        } else if (field === "country") {
          contextValue = billingAddress?.country || "";
        } else if (field === "province") {
          contextValue = billingAddress?.province || "";
        } else if (field === "postcode") {
          contextValue = billingAddress?.zip || "";
        }
        break;

      case "product_info": {
        if (field === "product_name") {
          contextValue =
            context.line_items?.map((item: any) => item.title) || [];
        } else if (field === "sku") {
          contextValue = context.line_items?.map((item: any) => item.sku) || [];
        }
        break;
      }

      case "order_info": {
        if (field === "order_quantity") {
          contextValue = context.line_items?.reduce(
            (acc: number, item: any) => acc + item.quantity,
            0,
          );
        } else if (field === "order_amount") {
          contextValue = context.total_price ?? 0;
        }
        break;
      }

      default:
        return false;
    }

    // Convert contextValue to string for comparison (except for numeric fields)
    const contextStr = contextValue?.toString() || "";
    const valueStr = value?.toString() || "";

    // Apply operator logic
    switch (operator) {
      case "contains": {
        if (field === "customer_tags") {
          // Handle customer_tags for both default_field and customer_account types
          const customerTags = contextValue || context.customerTags || [];
          const userSelectedTags = valueStr.split(",");
          return userSelectedTags.every((tag) => customerTags.includes(tag));
          // return customerTags.some((tag: string) =>
          //   tag.toLowerCase().includes(valueStr.toLowerCase()),
          // );
        }
        if (
          field === "order_items" ||
          field === "product_name" ||
          field === "sku"
        ) {
          return contextValue?.some((item: string) =>
            item.toLowerCase().includes(value.toLowerCase()),
          );
        }

        return contextStr.toLowerCase().includes(valueStr.toLowerCase());
      }

      case "does_not_contains": {
        if (field === "customer_tags") {
          // Handle customer_tags for both default_field and customer_account types
          const customerTags = contextValue || context.customerTags || [];
          const userSelectedTags = valueStr.split(",");
          return !userSelectedTags.every((tag) => customerTags.includes(tag));
          // return !customerTags.some((tag: string) =>
          //   tag.toLowerCase().includes(valueStr.toLowerCase()),
          // );
        }
        if (field === "order_items") {
          return !contextValue?.some((item: string) =>
            item.toLowerCase().includes(value.toLowerCase()),
          );
        }

        return !contextStr.toLowerCase().includes(valueStr.toLowerCase());
      }

      case "is_equal_to": {
        // For numeric fields, do numeric comparison
        if (
          field === "total_spent" ||
          field === "order_quantity" ||
          field === "order_amount" ||
          field === "number_of_product"
        ) {
          const contextNum = parseFloat(contextStr) || 0;
          const valueNum = parseFloat(valueStr) || 0;
          return contextNum === valueNum;
        }

        if (field === "order_items") {
          return contextValue?.some(
            (item: string) => item.toLowerCase() === value.toLowerCase(),
          );
        }

        return contextStr.toLowerCase() === valueStr.toLowerCase();
      }

      case "is_not_equal_to": {
        // For numeric fields, do numeric comparison
        if (
          field === "total_spent" ||
          field === "order_quantity" ||
          field === "order_amount" ||
          field === "number_of_product"
        ) {
          const contextNum = parseFloat(contextStr) || 0;
          const valueNum = parseFloat(valueStr) || 0;
          return contextNum !== valueNum;
        }
        if (field === "order_items") {
          return !contextValue?.some(
            (item: string) => item.toLowerCase() === value.toLowerCase(),
          );
        }
        return contextStr.toLowerCase() !== valueStr.toLowerCase();
      }

      case "greater_than": {
        return parseFloat(contextStr) > parseFloat(valueStr);
      }

      case "greater_than_or_equal_to": {
        return parseFloat(contextStr) >= parseFloat(valueStr);
      }

      case "less_than": {
        return parseFloat(contextStr) < parseFloat(valueStr);
      }

      case "less_than_or_equal_to": {
        return parseFloat(contextStr) <= parseFloat(valueStr);
      }

      default:
        return false;
    }
  }

  // Apply combination logic (AND/OR)
  if (combination === "AND") {
    // All conditions must be true
    return conditionList.every((condition) => checkCondition(condition));
  } else if (combination === "OR") {
    // At least one condition must be true
    return conditionList.some((condition) => checkCondition(condition));
  }

  // Default to AND logic if combination is not specified
  return conditionList.every((condition) => checkCondition(condition));
}

/**
 * Get customer tags
 */
export async function getCustomerDetail(customerId: string, graphql: any) {
  const customerDetail = await graphql(
    `
      query GetCustomer($id: ID!) {
        customer(id: $id) {
          tags
        }
      }
    `,
    {
      variables: {
        id: `gid://shopify/Customer/${customerId}`,
      },
    },
  );

  const data = await customerDetail.json();

  return data.data;
}

function calculateRunAt(action: any) {
  const { scheduleDate, scheduleType, afterUnit, afterNumber } = action;
  if (scheduleType === "date") {
    return new Date(scheduleDate);
  } else if (scheduleType === "number") {
    const unitMs: Record<string, number> = {
      Minutes: 60000,
      Hours: 3600000,
      Days: 86400000,
    };
    return new Date(Date.now() + afterNumber * (unitMs[afterUnit] || 0));
  } else {
    return new Date();
  }
}

export async function getGraphqlData(graphql: any) {
  const response = await graphql(`
    query GetGraphqlData {
      shop {
        currencyCode
      }
    }
  `);
  const data = await response.json();
  return data.data;
}
