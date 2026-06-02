import prisma from "./db.server";
export async function getGraphqlData(graphql: any) {
  const response = await graphql(`
    query shopInfo {
      shop {
        currencyCode
        timezoneAbbreviation
        ianaTimezone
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

export async function createQuantityBreakSetting(data: any, shop: string) {
  const existPriority = await prisma.settingB2BPricing.findFirst({
    where: {
      shop,
      priority: data.priority,
    },
  });

  if (existPriority) {
    throw new Error("Priority already exists");
  }

  const isDuplicateName = await prisma.settingB2BPricing.findFirst({
    where: {
      shop,
      name: data.discountName,
    },
  });

  if (isDuplicateName) {
    throw new Error("Name already exists");
  }

  const quantityBreakSetting = await prisma.settingB2BPricing.create({
    data: {
      shop,
      name: data.discountName,
      message: data.message,
      description: data.description,
      priority: data.priority,
      applyCustomerType: getApplyCustomerType(data.appliesTo),
      applyCustomerValueJson: getApplyCustomerValueJson(data.appliesTo, data),
      isExcludeCustomer: data.isExcludeCustomers,
      excludeCustomerOption: getExcludeCustomerOption(
        data.excludeCustomerOption,
      ),
      excludeCustomerValue: getExcludeCustomerValue(
        data.excludeCustomerOption,
        data,
      ),
      combinations: data.combinations,
      discountRanges: data.discountRanges,
      applyProductType: getApplyProductType(data.productTarget),
      applyProductValue: getApplyProductValue(data.productTarget, data),
      settingB2BPricingType: "QUANTITY_BREAK",
      startDate: data.startDateTime ? new Date(data.startDateTime) : null,
      endDate: data.endDateTime ? new Date(data.endDateTime) : null,
      isSetQuantityTo: data.isSetQuantityTo,
      tableSetting: {
        tableStyle: data.tableStyle,
        showAddToCart: data.showAddToCart,
        headerBackgroundColor: data.headerBackgroundColor,
        headerTextColor: data.headerTextColor,
        headerTextAlign: data.headerTextAlign,
        headerTextSize: data.headerTextSize,
        tableBackgroundColor: data.tableBackgroundColor,
        tableTextColor: data.tableTextColor,
        tableHoverBackgroundColor: data.tableHoverBackgroundColor,
        tableHoverTextColor: data.tableHoverTextColor,
        borderRadius: data.borderRadius,
        borderWidth: data.borderWidth,
        borderColor: data.borderColor,
        borderStyle: data.borderStyle,
      },
      isExcludeProducts: data.isExcludeProducts,
      excludeProductOption: getApplyProductType(data.excludeProductOption) as
        | "SPECIFIC_PRODUCTS"
        | "SPECIFIC_COLLECTIONS",
      excludeProductsValue: data.excludeProductsValue,
    },
  });

  return quantityBreakSetting;
}

export async function updateQuantityBreakSettingStatus(
  id: number,
  shop: string,
  status: string,
) {
  const isExist = await prisma.settingB2BPricing.findFirst({
    where: { id, shop },
  });

  if (!isExist) {
    throw new Error("Quantity break setting not found");
  }

  const currentDate = new Date();

  const updatedQuantityBreakSetting = await prisma.settingB2BPricing.update({
    where: { id, shop },
    data: {
      startDate: currentDate,
      endDate: status === "activate" ? null : currentDate,
    },
  });

  return updatedQuantityBreakSetting;
}

export async function updateQuantityBreakSetting(
  id: number,
  data: any,
  shop: string,
) {
  const isExist = await prisma.settingB2BPricing.findFirst({
    where: { id, shop },
  });

  if (!isExist) {
    throw new Error("Quantity break setting not found");
  }

  const existPriority = await prisma.settingB2BPricing.findFirst({
    where: {
      shop,
      priority: data.priority,
      id: {
        not: id,
      },
    },
  });

  if (existPriority) {
    throw new Error("Priority already exists");
  }

  const isDuplicateName = await prisma.settingB2BPricing.findFirst({
    where: {
      shop,
      name: data.discountName,
      id: {
        not: id,
      },
    },
  });

  if (isDuplicateName) {
    throw new Error("Name already exists");
  }

  const updatedQuantityBreakSetting = await prisma.settingB2BPricing.update({
    where: { id, shop },
    data: {
      shop,
      name: data.discountName,
      message: data.message,
      description: data.description,
      priority: data.priority,
      applyCustomerType: getApplyCustomerType(data.appliesTo),
      applyCustomerValueJson: getApplyCustomerValueJson(data.appliesTo, data),
      isExcludeCustomer: data.isExcludeCustomers,
      excludeCustomerOption: getExcludeCustomerOption(
        data.excludeCustomerOption,
      ),
      excludeCustomerValue: getExcludeCustomerValue(
        data.excludeCustomerOption,
        data,
      ),
      combinations: data.combinations,
      discountRanges: data.discountRanges,
      applyProductType: getApplyProductType(data.productTarget),
      applyProductValue: getApplyProductValue(data.productTarget, data),
      settingB2BPricingType: "QUANTITY_BREAK",
      startDate: data.startDateTime ? new Date(data.startDateTime) : null,
      endDate: data.endDateTime ? new Date(data.endDateTime) : null,
      isSetQuantityTo: data.isSetQuantityTo,
      isExcludeProducts: data.isExcludeProducts,
      excludeProductOption: getApplyProductType(data.excludeProductOption) as
        | "SPECIFIC_PRODUCTS"
        | "SPECIFIC_COLLECTIONS",
      excludeProductsValue: data.excludeProductsValue,
      tableSetting: {
        tableStyle: data.tableStyle,
        showAddToCart: data.showAddToCart,
        headerBackgroundColor: data.headerBackgroundColor,
        headerTextColor: data.headerTextColor,
        headerTextAlign: data.headerTextAlign,
        headerTextSize: data.headerTextSize,
        tableBackgroundColor: data.tableBackgroundColor,
        tableTextColor: data.tableTextColor,
        tableHoverBackgroundColor: data.tableHoverBackgroundColor,
        tableHoverTextColor: data.tableHoverTextColor,
        borderRadius: data.borderRadius,
        borderWidth: data.borderWidth,
        borderColor: data.borderColor,
        borderStyle: data.borderStyle,
      },
    },
  });

  return updatedQuantityBreakSetting;
}

export async function getQuantityBreakSetting(id: string, shop: string) {
  const quantityBreakSetting = await prisma.settingB2BPricing.findFirst({
    where: { id: parseInt(id), shop },
  });

  if (!quantityBreakSetting) {
    throw new Error("Quantity break setting not found");
  }

  return quantityBreakSetting;
}

function getApplyProductValue(productTarget: string, data: any) {
  switch (productTarget) {
    case "specific-products":
      return data.specificProducts;
    case "specific-collections":
      return data.specificCollections;
    default:
      return [];
  }
}

function getApplyProductType(productTarget: string) {
  switch (productTarget) {
    case "all-products":
      return "ALL_PRODUCTS";
    case "specific-products":
      return "SPECIFIC_PRODUCTS";
    case "specific-collections":
      return "SPECIFIC_COLLECTIONS";
    default:
      return null;
  }
}

function getExcludeCustomerValue(excludeCustomerOption: string, data: any) {
  switch (excludeCustomerOption) {
    case "specific-customers":
      return data.excludeCustomersValue;
    case "customer-tags":
      return data.excludeCustomerTagsValue;
  }
}

function getExcludeCustomerOption(excludeCustomerOption: string) {
  switch (excludeCustomerOption) {
    case "specific-customers":
      return "SPECIFIC_CUSTOMERS";
    case "customer-tags":
      return "CUSTOMER_TAGS";
  }
}

function getApplyCustomerValueJson(appliesTo: string, data: any) {
  switch (appliesTo) {
    case "specific-customers":
      return data.specificCustomers;
    case "customer-segments":
      return data.customerSegments;
    case "customer-tags":
      return data.customerTags;
    default:
      return [];
  }
}

function getApplyCustomerType(appliesTo: string) {
  switch (appliesTo) {
    case "all-customers":
      return "ALL_CUSTOMERS";
    case "logged-in-customers":
      return "LOGGED_IN_CUSTOMERS";
    case "specific-customers":
      return "SPECIFIC_CUSTOMERS";
    case "customer-segments":
      return "CUSTOMER_SEGMENTS";
    case "customer-tags":
      return "CUSTOMER_TAGS";
    default:
      return "ALL_CUSTOMERS";
  }
}

export function isAddedQuantityBreakAppBlock(content: string) {
  return content.includes(
    `blocks/quantity-breaks/${process.env.SHOPIFY_THEME_EXTENSION_ID}`,
  );
}
