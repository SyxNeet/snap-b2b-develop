import { type ShippingRuleSchema } from "~/routes/app.shipping-rules_.$id";
import prisma from "./db.server";

export const createShippingRule = async (
  shop: string,
  data: ShippingRuleSchema,
) => {
  // Extract rateRanges from data and prepare nested create structure
  const { rateRanges, ...shippingRuleData } = data;

  const shippingRule = await prisma.shippingRule.create({
    data: {
      shop,
      ...shippingRuleData,
      rateRanges: {
        create: rateRanges.map((range) => ({
          from: range.from,
          to: range.to,
          rateCalculation: range.rateCalculation,
          value: range.value,
          // Only include unit for weight-based rules
          ...("unit" in range && range.unit ? { unit: range.unit } : {}),
        })),
      },
    },
    include: {
      rateRanges: true,
    },
  });

  return shippingRule;
};

export const getShippingRule = async (id: number, shop: string) => {
  const shippingRule = await prisma.shippingRule.findUnique({
    where: { id, shop },
    include: { rateRanges: true },
  });

  if (!shippingRule) {
    throw new Error(`Shipping rule with id ${id} not found`);
  }

  return shippingRule;
};

export const updateShippingRule = async (
  id: number,
  shop: string,
  data: ShippingRuleSchema,
) => {
  // Extract rateRanges from data and prepare update structure
  const { rateRanges, ...shippingRuleData } = data;

  // First verify the shipping rule exists and belongs to the shop
  const existingRule = await prisma.shippingRule.findUnique({
    where: { id, shop },
  });

  if (!existingRule) {
    throw new Error(`Shipping rule with id ${id} not found`);
  }

  // Update the shipping rule and replace rate ranges
  const updatedShippingRule = await prisma.shippingRule.update({
    where: { id, shop },
    data: {
      ...shippingRuleData,
      rateRanges: {
        // Delete all existing rate ranges and create new ones
        deleteMany: {},
        create: rateRanges.map((range) => ({
          from: range.from,
          to: range.to,
          rateCalculation: range.rateCalculation,
          value: range.value,
          // Only include unit for weight-based rules
          ...("unit" in range && range.unit ? { unit: range.unit } : {}),
        })),
      },
    },
    include: {
      rateRanges: true,
    },
  });

  return updatedShippingRule;
};

export const activateShippingRule = async (id: number, shop: string) => {
  const now = new Date();
  now.setSeconds(0);
  now.setMilliseconds(0);

  const shippingRule = await prisma.shippingRule.update({
    where: { id, shop },
    data: { startDate: now, endDate: null },
    include: {
      rateRanges: true,
    },
  });

  return shippingRule;
};

export const deactivateShippingRule = async (id: number, shop: string) => {
  const now = new Date();
  now.setSeconds(0);
  now.setMilliseconds(0);

  const shippingRule = await prisma.shippingRule.update({
    where: { id, shop },
    data: { endDate: now },
    include: {
      rateRanges: true,
    },
  });

  return shippingRule;
};

export const getAllShippingRules = async (shop: string) => {
  const shippingRules = await prisma.shippingRule.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  return shippingRules;
};

export const bulkDeleteShippingRule = async (shop: string, ids: number[]) => {
  const shippingRules = await prisma.shippingRule.deleteMany({
    where: { shop, id: { in: ids } },
  });

  return shippingRules;
};

export const bulkActivateShippingRule = async (shop: string, ids: number[]) => {
  const shippingRules = await prisma.shippingRule.updateMany({
    where: { shop, id: { in: ids } },
    data: {
      startDate: new Date(),
      endDate: null,
    },
  });

  return shippingRules;
};

export const bulkDeactivateShippingRule = async (
  shop: string,
  ids: number[],
) => {
  const shippingRules = await prisma.shippingRule.updateMany({
    where: { shop, id: { in: ids } },
    data: {
      endDate: new Date(),
    },
  });

  return shippingRules;
};

export const getActiveShippingRules = async (shop: string) => {
  const shippingRules = await prisma.shippingRule.findMany({
    where: {
      shop,
      startDate: { lte: new Date() },
      OR: [
        {
          endDate: null,
        },
        {
          endDate: {
            gte: new Date(),
          },
        },
      ],
    },
    orderBy: {
      priority: "asc",
    },
  });

  return shippingRules;
};
