import prisma from "./db.server";
import { upsertAppMetafields } from "./shopify-metafields.server";
import type { RestResources } from "@shopify/shopify-api/rest/admin/2024-07";
import type { Session } from "@shopify/shopify-app-remix/server";
import type { AdminApiContextWithRest } from "node_modules/@shopify/shopify-app-remix/dist/ts/server/clients";
export async function getTaxDisplaySettings(shop: string) {
  try {
    const settings = await prisma.settingTaxDisplay.findMany({
      where: { shop },
    });
    return settings;
  } catch (error) {
    console.error(error);
    return null;
  }
}
export async function getTaxDisplaySettingById(shop: string, id: number) {
  try {
    const setting = await prisma.settingTaxDisplay.findUnique({
      where: { shop, id },
    });
    return setting;
  } catch (error) {
    console.error(error);
    return null;
  }
}
export async function creatTaxDisplaySetting(shop: string, data: any) {
  try {
    const existSetting = await prisma.settingTaxDisplay.findFirst({
      where: { shop, name: data.name },
    });
    if (existSetting) {
      throw new Error(`There is tax display setting with this name already`);
    }

    const existPrioritySetting = await prisma.settingTaxDisplay.findFirst({
      where: { shop, priority: data.priority },
    });
    if (existPrioritySetting) {
      throw new Error(
        `PRIORITY_EXIST-There is "${existPrioritySetting.name}" at priority number "${existPrioritySetting.priority}", please change priority number`,
      );
    }

    const setting = await prisma.settingTaxDisplay.create({
      data: {
        shop,
        name: data.name,
        priority: data.priority,
        applyCustomers: data.applyCustomers,
        applyProducts: data.applyProducts,
        taxDisplay: data.taxDisplay,
        applyFor: data.applyFor,
        includeTaxInPrice: data.includeTaxInPrice,
      },
    });
    return { success: true, data: setting };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function updateTaxDisplaySetting(
  shop: string,
  id: number,
  data: any,
) {
  try {
    const existSetting = await prisma.settingTaxDisplay.findFirst({
      where: {
        shop,
        name: data.name,
        id: { not: id },
      },
    });
    if (existSetting) {
      throw new Error(`There is tax display setting with this name already`);
    }
    const existPrioritySetting = await prisma.settingTaxDisplay.findFirst({
      where: {
        shop,
        priority: data.priority,
        id: { not: id },
      },
    });
    if (existPrioritySetting) {
      throw new Error(
        `PRIORITY_EXIST-There is "${existPrioritySetting.name}" at priority number "${existPrioritySetting.priority}", please change priority number`,
      );
    }

    const setting = await prisma.settingTaxDisplay.update({
      where: { shop, id },
      data: {
        name: data.name,
        priority: data.priority,
        applyCustomers: data.applyCustomers,
        applyProducts: data.applyProducts,
        taxDisplay: data.taxDisplay,
        applyFor: data.applyFor,
        includeTaxInPrice: data.includeTaxInPrice,
      },
    });
    return { success: true, data: setting };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function activeTaxDisplaySetting(shop: string, id: number) {
  try {
    const taxSetting = await getTaxDisplaySettingById(shop, id);

    const setting = await prisma.settingTaxDisplay.update({
      where: { shop, id },
      data: { status: !taxSetting?.status },
    });
    return { success: true, data: setting };
  } catch (error) {
    console.error(error);
    return null;
  }
}
export async function checkActiveTaxDisplaySetting(
  shop: string,
  id: number,
  type: string,
) {
  try {
    let status = false;
    if (type === "activate") {
      status = true;
    } else {
      status = false;
    }
    const setting = await prisma.settingTaxDisplay.update({
      where: { shop, id },
      data: { status },
    });
    return { success: true, data: setting };
  } catch (error) {
    console.error(error);
    return null;
  }
}
export async function deleteTaxDisplaySetting(shop: string, id: number) {
  try {
    const setting = await prisma.settingTaxDisplay.delete({
      where: { shop, id },
    });
    return { success: true, data: setting };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function upsertTaxdisplayMetafield(shop: string, graphql: any) {
  try {
    const metaData = await prisma.settingTaxDisplay.findMany({
      where: {
        shop,
        status: true,
      },
      orderBy: {
        priority: "asc",
      },
    });

    await upsertAppMetafields({
      graphql,
      key: "setting-tax-display",
      value: JSON.stringify(metaData),
      type: "json",
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export const getTaxData = async (
  admin: AdminApiContextWithRest<RestResources>,
  session: Session,
) => {
  const data = await admin.rest.resources.Country.all({
    session: session,
  });
  return { data };
};

export const getCollectionData = async (
  admin: AdminApiContextWithRest<RestResources>,
  session: Session,
) => {
  const allCollections: Array<{ title: string; handle: string; id: string }> =
    [];
  let hasNextPage = true;
  let endCursor: string | null = null;

  while (hasNextPage) {
    const query = `query GetCollections($first: Int!, $after: String) {
      collections(first: $first, after: $after ,query: "collection_type:custom") {
        nodes {
          title
          handle
          id
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }`;

    const variables: { first: number; after: string | null } = {
      first: 250,
      after: endCursor,
    };

    const res = await admin.graphql(query, { variables });
    const data: any = await res.json();

    if (data.data?.collections?.nodes) {
      allCollections.push(...data.data.collections.nodes);
    }

    hasNextPage = data.data?.collections?.pageInfo?.hasNextPage || false;
    endCursor = data.data?.collections?.pageInfo?.endCursor || null;
  }

  return allCollections;
};

export const getTaxRateDate = async (shop: string) => {
  try {
    const taxRate = await prisma.settingTaxRate.findMany({
      where: { shop },
    });
    return { success: true, data: taxRate?.[0]?.countries };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
};
export const upsertTaxRate = async (shop: string, data: any) => {
  try {
    const taxRate = await prisma.settingTaxRate.upsert({
      where: { shop: shop },
      update: { countries: data },
      create: { shop, countries: data },
    });
    return { data: taxRate };
  } catch (error) {
    return error;
  }
};
export const createTaxRateMetafield = async (graphql: any, data: any) => {
  try {
    await upsertAppMetafields({
      graphql,
      key: "setting-tax-rate",
      value: JSON.stringify(data?.data),
      type: "json",
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
};
interface TaxRate {
  id: number;
  name: string;
  code: string;
  tax_rates: number;
  collectionData: any[];
}
export const compareTaxRate = async (taxSync: TaxRate[], taxDb: TaxRate[]) => {
  const taxRateList = taxSync.map((item) => {
    const taxRate = taxDb?.find((tax) => tax.id === item.id);
    return {
      ...item,
      collectionData: taxRate?.collectionData,
    };
  });
  return taxRateList;
};
