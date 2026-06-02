import { type NetTermStatus } from "@prisma/client";
import prisma from "~/services/db.server";
import { type NetTermInput } from "./types";

export const caculateDraftOrder = async (
  graphql: any,
  createDraftOrderInput: any,
) => {
  try {
    const response = await graphql(
      `
        mutation draftOrderCalculate($input: DraftOrderInput!) {
          draftOrderCalculate(input: $input) {
            calculatedDraftOrder {
              customer {
                id
                defaultEmailAddress {
                  emailAddress
                }
                firstName
                numberOfOrders
                defaultAddress {
                  id
                  firstName
                  lastName
                  address1
                  address2
                  city
                  provinceCode
                  zip
                  countryCodeV2
                }
                taxExempt
              }
              billingAddressMatchesShippingAddress
              totalPriceSet {
                presentmentMoney {
                  amount
                  currencyCode
                }
                shopMoney {
                  amount
                  currencyCode
                }
              }
              lineItems {
                appliedDiscount {
                  amountSet {
                    presentmentMoney {
                      amount
                      currencyCode
                    }
                    shopMoney {
                      amount
                      currencyCode
                    }
                  }
                  value
                  valueType
                  description
                }
                discountedTotalSet {
                  presentmentMoney {
                    amount
                    currencyCode
                  }
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                product {
                  id
                  title
                }
                quantity
                requiresShipping
                sku
                taxable
                title
                variantTitle
                variant {
                  id
                }
                weight {
                  value
                  unit
                }
              }
              totalTaxSet {
                presentmentMoney {
                  amount
                  currencyCode
                }
                shopMoney {
                  amount
                  currencyCode
                }
              }
              totalDiscountsSet {
                presentmentMoney {
                  amount
                  currencyCode
                }
                shopMoney {
                  amount
                  currencyCode
                }
              }
              shippingLine {
                id
                custom
                shippingRateHandle
                title
                originalPriceSet {
                  presentmentMoney {
                    amount
                    currencyCode
                  }
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
              }
              presentmentCurrencyCode
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          input: createDraftOrderInput,
        },
      },
    );
    const responseData = await response.json();

    // Check for user errors
    if (responseData.data.draftOrderCalculate?.userErrors?.length > 0) {
      // console.error("🚀 ~ caculateDraftOrder ~ userErrors:", responseData.data.draftOrderCalculate.userErrors);
      throw new Error(
        `Draft order calculation failed: ${responseData.data.draftOrderCalculate.userErrors.map((err: any) => err.message).join(", ")}`,
      );
    }

    return responseData.data.draftOrderCalculate.calculatedDraftOrder;
  } catch (error) {
    console.error(error);
    return null;
  }
};

export async function createDraftOrder(
  graphql: any,
  createDraftOrderInput: any,
) {
  try {
    const response = await graphql(
      `
        mutation draftOrderCreate($input: DraftOrderInput!) {
          draftOrderCreate(input: $input) {
            draftOrder {
              id
              poNumber
              invoiceUrl
              name
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
      {
        variables: {
          input: createDraftOrderInput,
        },
      },
    );

    const responseData = await response.json();

    if (responseData.data.draftOrderCreate?.userErrors?.length > 0) {
      throw new Error(
        `Draft order creation failed: ${responseData.data.draftOrderCreate.userErrors.map((err: any) => err.message).join(", ")}`,
      );
    }

    if (!responseData.data.draftOrderCreate?.draftOrder) {
      console.error("🚀 ~ createDraftOrder ~ draftOrder is null");
      throw new Error("Draft order creation failed: draftOrder is null");
    }

    return responseData.data.draftOrderCreate.draftOrder.name;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function createNetTerm(data: NetTermInput, shop: string) {
  const netTerm = await prisma.netTerm.create({
    data: {
      shop,
      name: data.name,
      priority: data.priority,
      applyCustomerOptions: data.applyCustomerOptions,
      applyCustomerValue: data.applyCustomerValue as any,
      conditionType: data.conditionType,
      conditionValue: data.conditionValue,
      applyNetTermWithinOption: data.applyNetTermWithinOption,
      applyNetTermWithinValue: data.applyNetTermWithinValue as any,
      isAutoAddTagOrders: data.isAutoAddTagOrders,
      isAutoSendInvoice: data.isAutoSendInvoice,
      formName: data.formName,
      applyProductOption: data.applyProductOption,
      applyProductValue: data.applyProductValue as any,
      orderTag: data.orderTag ?? "",
      formFields: data.formFields as any,
      status: "INACTIVE",
    },
  });

  return netTerm;
}

export async function updateNetTerm(
  data: NetTermInput,
  id: number,
  shop: string,
) {
  const netTerm = await prisma.netTerm.update({
    where: {
      id,
    },
    data: {
      shop,
      name: data.name,
      priority: data.priority,
      applyCustomerOptions: data.applyCustomerOptions,
      applyCustomerValue: data.applyCustomerValue as any,
      conditionType: data.conditionType,
      conditionValue: data.conditionValue,
      applyNetTermWithinOption: data.applyNetTermWithinOption,
      applyNetTermWithinValue: data.applyNetTermWithinValue as any,
      isAutoAddTagOrders: data.isAutoAddTagOrders,
      isAutoSendInvoice: data.isAutoSendInvoice,
      formName: data.formName,
      applyProductOption: data.applyProductOption,
      applyProductValue: data.applyProductValue as any,
      orderTag: data.orderTag ?? "",
      formFields: data.formFields as any,
      status: data.status,
    },
  });

  return netTerm;
}

export async function deleteNetTerm(id: number, shop: string) {
  const netTerm = await prisma.netTerm.delete({
    where: {
      id,
      shop,
    },
  });

  return netTerm;
}

export async function getNetTermById(id: number, shop: string) {
  const netTerm = await prisma.netTerm.findUnique({
    where: {
      id,
      shop,
    },
  });

  return netTerm;
}

export async function updateNetTermStatus(
  id: number,
  shop: string,
  status: NetTermStatus,
) {
  const netTerm = await prisma.netTerm.update({
    where: {
      id,
      shop,
    },
    data: {
      status,
    },
  });

  return netTerm;
}

export async function increaseNetTermSettingCount(shop: string) {
  await prisma.merchant.update({
    where: {
      shop,
    },
    data: {
      netTermSettingCount: { increment: 1 },
    },
  });
}

export async function checkDuplicateName(
  name: string,
  shop: string,
  id?: number,
) {
  const netTerm = await prisma.netTerm.findFirst({
    where: {
      name,
      shop,
      ...(id && { id: { not: id } }),
    },
  });

  return !!netTerm;
}

export async function checkDuplicatePriority(
  priority: number,
  shop: string,
  id?: number,
) {
  const netTerm = await prisma.netTerm.findFirst({
    where: { priority, shop, ...(id && { id: { not: id } }) },
  });

  return !!netTerm;
}
