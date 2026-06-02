import prisma from "./db.server";
import { upsertAppMetafieldsV2 } from "./shopify-metafields.server";

export async function getTaxExemptSettings(shop: string) {
  try {
    const settings = await prisma.settingTaxExempt.findMany({
      where: { shop },
      orderBy: { priority: "asc" },
    });
    return settings;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function getTaxExemptSettingById(shop: string, id: number) {
  try {
    const setting = await prisma.settingTaxExempt.findUnique({
      where: { shop, id },
    });
    return setting;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function createTaxExemptSetting(shop: string, data: any) {
  try {
    const existSetting = await prisma.settingTaxExempt.findFirst({
      where: { shop, name: data.name },
    });
    if (existSetting) {
      throw new Error("There is a tax exempt rule with this name already");
    }

    const existPrioritySetting = await prisma.settingTaxExempt.findFirst({
      where: { shop, priority: data.priority },
    });
    if (existPrioritySetting) {
      throw new Error(
        `PRIORITY_EXIST-There is "${existPrioritySetting.name}" at priority ${existPrioritySetting.priority}, please use a different priority`,
      );
    }

    const setting = await prisma.settingTaxExempt.create({
      data: {
        shop,
        name: data.name,
        priority: data.priority ?? 0,
        applyCustomers: data.applyCustomers ?? {},
        config: data.config ?? {},
      },
    });
    return { success: true, data: setting };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function updateTaxExemptSetting(
  shop: string,
  id: number,
  data: any,
) {
  try {
    const existSetting = await prisma.settingTaxExempt.findFirst({
      where: {
        shop,
        name: data.name,
        id: { not: id },
      },
    });
    if (existSetting) {
      throw new Error("There is a tax exempt rule with this name already");
    }
    const existPrioritySetting = await prisma.settingTaxExempt.findFirst({
      where: {
        shop,
        priority: data.priority,
        id: { not: id },
      },
    });
    if (existPrioritySetting) {
      throw new Error(
        `PRIORITY_EXIST-There is "${existPrioritySetting.name}" at priority ${existPrioritySetting.priority}, please use a different priority`,
      );
    }

    await prisma.settingTaxExempt.update({
      where: { shop, id },
      data: {
        name: data.name,
        priority: data.priority ?? 0,
        applyCustomers: data.applyCustomers ?? {},
        config: data.config ?? {},
      },
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function activeTaxExemptSetting(shop: string, id: number) {
  try {
    const current = await getTaxExemptSettingById(shop, id);
    if (!current) return { success: false, error: "Not found" };
    await prisma.settingTaxExempt.update({
      where: { shop, id },
      data: { status: !current.status },
    });
    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false, error: (error as Error).message };
  }
}

export async function checkActiveTaxExemptSetting(
  shop: string,
  id: number,
  type: "activate" | "deactivate",
) {
  try {
    const status = type === "activate";
    await prisma.settingTaxExempt.update({
      where: { shop, id },
      data: { status },
    });
    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false, error: (error as Error).message };
  }
}

export async function deleteTaxExemptSetting(shop: string, id: number) {
  try {
    await prisma.settingTaxExempt.delete({
      where: { shop, id },
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function upsertTaxExemptMetafield(shop: string, graphql: any) {
  try {
    const rules = await prisma.settingTaxExempt.findMany({
      where: { shop, status: true },
      orderBy: { priority: "asc" },
    });

    // Enrich tax exempt metafield with relevant global Shopify tax settings
    // so storefront components (cart-tax-exemption, quick-order-form) can
    // decide if auto-exempt behavior is compatible with the shop's tax setup.
    let taxesIncluded: boolean | null = null;
    let taxShipping: boolean | null = null;

    try {
      const response = await graphql(`
        #graphql
        query SnapB2BTaxSettings {
          shop {
            taxesIncluded
            taxShipping
          }
        }
      `);

      const result = await response.json();
      const shopData = result?.data?.shop;
      if (shopData) {
        if (typeof shopData.taxesIncluded === "boolean") {
          taxesIncluded = shopData.taxesIncluded;
        }
        if (typeof shopData.taxShipping === "boolean") {
          taxShipping = shopData.taxShipping;
        }
      }
    } catch (error) {
      console.error("Failed to fetch shop tax settings for tax exempt metafield", error);
    }

    const payload: any = { rules };
    if (taxesIncluded !== null || taxShipping !== null) {
      payload.global = {
        ...(taxesIncluded !== null && { taxesIncluded }),
        ...(taxShipping !== null && { taxShipping }),
      };
    }

    await upsertAppMetafieldsV2({
      graphql,
      metafields: [
        {
          namespace: "setting",
          key: "setting-tax-exempt",
          value: JSON.stringify(payload),
          type: "json",
        },
      ],
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}
