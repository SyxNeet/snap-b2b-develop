/*
  Warnings:

  - You are about to drop the `ProductUnitPrice` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProductVariantUnitPrice` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ProductVariantUnitPrice" DROP CONSTRAINT "ProductVariantUnitPrice_productUnitPriceId_fkey";

-- DropTable
DROP TABLE "ProductUnitPrice";

-- DropTable
DROP TABLE "ProductVariantUnitPrice";

-- CreateTable
CREATE TABLE "SettingUnitPrice" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productTitle" TEXT NOT NULL,
    "productImageUrl" TEXT NOT NULL,
    "numberOfUnits" DECIMAL(65,30) NOT NULL,
    "unitOfMeasurement" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingUnitPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettingProductVariantUnitPrice" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "numberOfUnits" DECIMAL(65,30) NOT NULL,
    "unitOfMeasurement" TEXT NOT NULL,
    "priceFormat" TEXT NOT NULL,
    "settingUnitPriceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingProductVariantUnitPrice_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SettingProductVariantUnitPrice" ADD CONSTRAINT "SettingProductVariantUnitPrice_settingUnitPriceId_fkey" FOREIGN KEY ("settingUnitPriceId") REFERENCES "SettingUnitPrice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
