-- CreateEnum
CREATE TYPE "CustomerType" AS ENUM ('ALL_CUSTOMERS', 'LOGGED_IN_CUSTOMERS', 'NON_LOGGED_IN_CUSTOMERS', 'CUSTOMER_TAGS');

-- CreateEnum
CREATE TYPE "ApplyMarketsType" AS ENUM ('ALL_MARKETS', 'SELECTED_MARKETS');

-- CreateEnum
CREATE TYPE "B2BPricingType" AS ENUM ('PRICE_RULE', 'PRICE_LIST');

-- CreateEnum
CREATE TYPE "ApplyProductType" AS ENUM ('ALL_PRODUCTS', 'SPECIFIC_PRODUCTS', 'SPECIFIC_COLLECTIONS');

-- CreateEnum
CREATE TYPE "PriceDisplayType" AS ENUM ('SHOW_NEW_PRICE', 'SHOW_NEW_PRICE_AND_COMPARE_AT_PRICE', 'SHOW_NEW_PRICE_AND_ORIGINAL_PRICE');

-- CreateTable
CREATE TABLE "SettingB2BPricing" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "applyCustomerType" "CustomerType" NOT NULL,
    "applyCustomerValue" TEXT[],
    "applyMarketsType" "ApplyMarketsType" NOT NULL,
    "applyMarketsValue" TEXT[],
    "b2bPricingType" "B2BPricingType" NOT NULL,
    "b2bPricingSetting" JSONB NOT NULL,
    "applyProductType" "ApplyProductType" NOT NULL,
    "applyProductValue" JSONB NOT NULL,
    "priceDisplayType" "PriceDisplayType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingB2BPricing_pkey" PRIMARY KEY ("id")
);
