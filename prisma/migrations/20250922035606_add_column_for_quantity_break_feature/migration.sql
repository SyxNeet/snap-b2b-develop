-- CreateEnum
CREATE TYPE "ExcludeCustomerOption" AS ENUM ('SPECIFIC_CUSTOMERS', 'CUSTOMER_TAGS');

-- CreateEnum
CREATE TYPE "SettingB2BPricingType" AS ENUM ('B2B_PRICE', 'QUANTITY_BREAK');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CustomerType" ADD VALUE 'SPECIFIC_CUSTOMERS';
ALTER TYPE "CustomerType" ADD VALUE 'CUSTOMER_SEGMENTS';

-- AlterTable
ALTER TABLE "SettingB2BPricing" ADD COLUMN     "applyCustomerValueJson" JSONB,
ADD COLUMN     "combinations" JSONB,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "discountRanges" JSONB,
ADD COLUMN     "excludeCustomerOption" "ExcludeCustomerOption",
ADD COLUMN     "excludeCustomerValue" JSONB,
ADD COLUMN     "isExcludeCustomer" BOOLEAN DEFAULT false,
ADD COLUMN     "message" TEXT,
ADD COLUMN     "settingB2BPricingType" "SettingB2BPricingType" NOT NULL DEFAULT 'B2B_PRICE',
ALTER COLUMN "applyCustomerType" DROP NOT NULL,
ALTER COLUMN "applyMarketsType" DROP NOT NULL,
ALTER COLUMN "b2bPricingType" DROP NOT NULL,
ALTER COLUMN "b2bPricingSetting" DROP NOT NULL,
ALTER COLUMN "applyProductType" DROP NOT NULL,
ALTER COLUMN "applyProductValue" DROP NOT NULL,
ALTER COLUMN "priceDisplayType" DROP NOT NULL;
