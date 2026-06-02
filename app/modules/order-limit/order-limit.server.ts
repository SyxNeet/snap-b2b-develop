import { Prisma } from "@prisma/client";
import prisma from "~/services/db.server";
import { upsertAppMetafields } from "~/services/shopify-metafields.server";
import { type OrderLimitFormData } from "./schemas/order-limit.schema";

export async function getGraphqlData(graphql: any) {
  const response = await graphql(`
    query shopInfo {
      shop {
        currencyCode
        currencyFormats {
          moneyFormat
        }
      }
      themes(first: 1, roles: MAIN) {
        edges {
          node {
            id
            name
            role
            files(filenames: "templates/product.json") {
              nodes {
                body {
                  ... on OnlineStoreThemeFileBodyText {
                    content
                  }
                }
              }
            }
          }
        }
      }
    }
  `);

  const data = await response.json();

  return data.data;
}

export async function createOrderLimit(
  data: OrderLimitFormData,
  shop: string,
  graphql?: any,
) {
  const isDuplicateName = await prisma.orderLimit.findFirst({
    where: {
      shop,
      name: data.name,
    },
  });

  if (isDuplicateName) {
    throw new Error("Name already exists");
  }

  const isDuplicatePriority = await prisma.orderLimit.findFirst({
    where: {
      shop,
      priority: data.priority as number,
    },
  });

  if (isDuplicatePriority) {
    throw new Error("Priority already exists");
  }

  const orderLimit = await prisma.orderLimit.create({
    data: {
      shop,
      name: data.name,
      priority: data.priority as number,
      isActive: true,
      applyCustomerType: data.applyCustomerType,
      applyCustomerValue: data.applyCustomerValue,
      excludeCustomers: data.excludeCustomers,
      excludeCustomerOption: data.excludeCustomerOption,
      excludeCustomerValue: data.excludeCustomerValue,
      applyProductType: data.applyProductType,
      applyProductValue: data.applyProductValue,
      excludeProducts: data.excludeProducts,
      excludeProductOption: data.excludeProductOption,
      excludeProductValue: data.excludeProductValue,
      limitLevel: data.limitLevel,
      limitType: data.limitType,
      limitValue: new Prisma.Decimal(data.limitValue),
      warningIcon: data.warningIcon,
      warningMessage: data.warningMessage,
      backgroundColor: data.backgroundColor,
      textColor: data.textColor,
      textSize: data.textSize as number,
    },
  });

  const orderLimitList = await prisma.orderLimit.findMany({
    where: {
      shop,
      isActive: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const upsertMetafieldResponse = await upsertAppMetafields({
    graphql: graphql,
    key: "order-limit",
    value: JSON.stringify(orderLimitList),
    namespace: "setting",
    type: "json",
  });

  if (upsertMetafieldResponse.data.metafieldsSet.userErrors.length > 0) {
    throw new Error("Failed to upsert metafield");
  }

  return orderLimit;
}

export async function getOrderLimitById(id: number, shop: string) {
  const orderLimit = await prisma.orderLimit.findFirst({
    where: {
      id,
      shop,
    },
  });

  return orderLimit;
}

export async function updateOrderLimit(
  data: OrderLimitFormData,
  shop: string,
  id: number,
  graphql?: any,
) {
  const isDuplicateName = await prisma.orderLimit.findFirst({
    where: {
      shop,
      name: data.name,
      id: { not: id },
    },
  });

  if (isDuplicateName) {
    throw new Error("Name already exists");
  }

  const isDuplicatePriority = await prisma.orderLimit.findFirst({
    where: {
      shop,
      priority: data.priority as number,
      id: { not: id },
    },
  });

  if (isDuplicatePriority) {
    throw new Error("Priority already exists");
  }

  const orderLimit = await prisma.orderLimit.update({
    where: {
      id,
      shop,
    },
    data: {
      name: data.name,
      priority: data.priority as number,
      applyCustomerType: data.applyCustomerType,
      applyCustomerValue: data.applyCustomerValue,
      excludeCustomers: data.excludeCustomers,
      excludeCustomerOption: data.excludeCustomerOption,
      excludeCustomerValue: data.excludeCustomerValue,
      applyProductType: data.applyProductType,
      applyProductValue: data.applyProductValue,
      excludeProducts: data.excludeProducts,
      excludeProductOption: data.excludeProductOption,
      excludeProductValue: data.excludeProductValue,
      limitLevel: data.limitLevel,
      limitType: data.limitType,
      limitValue: data.limitValue,
      warningIcon: data.warningIcon,
      warningMessage: data.warningMessage,
      backgroundColor: data.backgroundColor,
      textColor: data.textColor,
      textSize: data.textSize as number,
    },
  });

  const orderLimitList = await prisma.orderLimit.findMany({
    where: {
      shop,
      isActive: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const upsertMetafieldResponse = await upsertAppMetafields({
    graphql: graphql,
    key: "order-limit",
    value: JSON.stringify(orderLimitList),
    namespace: "setting",
    type: "json",
  });

  if (upsertMetafieldResponse.data.metafieldsSet.userErrors.length > 0) {
    throw new Error("Failed to upsert metafield");
  }

  return orderLimit;
}

export async function getAllOrderLimits(shop: string) {
  const orderLimits = await prisma.orderLimit.findMany({
    where: {
      shop,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return orderLimits;
}

export async function deleteOrderLimitByIds(
  params: number[],
  shop: string,
  graphql?: any,
) {
  await prisma.orderLimit.deleteMany({
    where: {
      shop,
      id: { in: params },
    },
  });

  const orderLimitList = await prisma.orderLimit.findMany({
    where: {
      shop,
      isActive: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const upsertMetafieldResponse = await upsertAppMetafields({
    graphql: graphql,
    key: "order-limit",
    value: JSON.stringify(orderLimitList),
    namespace: "setting",
    type: "json",
  });

  if (upsertMetafieldResponse.data.metafieldsSet.userErrors.length > 0) {
    throw new Error("Failed to upsert metafield");
  }
}

export async function updateOrderLimitStatus(
  status: boolean,
  shop: string,
  id: number,
  graphql?: any,
) {
  const isExist = await prisma.orderLimit.findFirst({
    where: { id, shop },
  });

  if (!isExist) {
    throw new Error("Order limit not found");
  }

  const orderLimit = await prisma.orderLimit.update({
    where: { id, shop },
    data: { isActive: status },
  });

  const orderLimitList = await prisma.orderLimit.findMany({
    where: {
      shop,
      isActive: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const upsertMetafieldResponse = await upsertAppMetafields({
    graphql: graphql,
    key: "order-limit",
    value: JSON.stringify(orderLimitList),
    namespace: "setting",
    type: "json",
  });

  if (upsertMetafieldResponse.data.metafieldsSet.userErrors.length > 0) {
    throw new Error("Failed to upsert metafield");
  }

  return orderLimit;
}

export async function bulkUpdateStatusOrderLimit(
  params: number[],
  shop: string,
  status: boolean,
  graphql?: any,
) {
  await prisma.orderLimit.updateMany({
    where: {
      shop,
      id: { in: params },
    },
    data: { isActive: status },
  });

  const orderLimitList = await prisma.orderLimit.findMany({
    where: {
      shop,
      isActive: true,
    },
    orderBy: {
      priority: "asc",
    },
  });

  const upsertMetafieldResponse = await upsertAppMetafields({
    graphql: graphql,
    key: "order-limit",
    value: JSON.stringify(orderLimitList),
    namespace: "setting",
    type: "json",
  });

  if (upsertMetafieldResponse.data.metafieldsSet.userErrors.length > 0) {
    throw new Error("Failed to upsert metafield");
  }
}
