import type { ProductUnitPrice } from "~/routes/app.price.setting.unit-price";
import prisma from "./db.server";

export async function getUnitPriceSettings(shop: string) {
  try {
    const settings = await prisma.settingUnitPrice.findMany({
      where: { shop },
      include: {
        productVariants: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return {
      success: true,
      data: settings.map((setting) => ({
        id: setting.productId,
        title: setting.productTitle,
        imageUrl: setting.productImageUrl,
        numberOfUnits: Number(setting.numberOfUnits),
        unitOfMeasurement: setting.unitOfMeasurement,
        isExpanded: true,
        variants: setting.productVariants.map((variant) => ({
          id: variant.variantId,
          title: variant.title,
          numberOfUnits: Number(variant.numberOfUnits),
          unitOfMeasurement: variant.unitOfMeasurement,
          priceFormat: variant.priceFormat,
        })),
      })),
    };
  } catch (error) {
    console.error("Error fetching unit price settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      data: [],
    };
  }
}

export async function createUnitPrice(shop: string, data: ProductUnitPrice[]) {
  try {
    // Use transaction to ensure all operations succeed or fail together
    const result = await prisma.$transaction(async (tx) => {
      // First, delete ALL existing settings for this shop
      // This ensures that removed products are properly deleted
      await tx.settingUnitPrice.deleteMany({
        where: {
          shop,
        },
      });

      const createdSettings = [];

      // Then create new settings for all products in the current form data
      // Create them sequentially with a small delay to ensure different createdAt timestamps
      for (let i = 0; i < data.length; i++) {
        const product = data[i];

        // Add a small delay to ensure different createdAt times (preserve order)
        if (i > 0) {
          await new Promise(resolve => setTimeout(resolve, 1));
        }

        const settingUnitPrice = await tx.settingUnitPrice.create({
          data: {
            shop,
            productId: product.id,
            productTitle: product.title,
            productImageUrl: product.imageUrl,
            numberOfUnits: product.numberOfUnits,
            unitOfMeasurement: product.unitOfMeasurement,
            productVariants: {
              create: product.variants.map((variant) => ({
                variantId: variant.id,
                title: variant.title,
                numberOfUnits: variant.numberOfUnits,
                unitOfMeasurement: variant.unitOfMeasurement,
                priceFormat: variant.priceFormat,
              })),
            },
          },
          include: {
            productVariants: true,
          },
        });

        createdSettings.push(settingUnitPrice);
      }

      return createdSettings;
    });

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error("Error creating unit price settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
