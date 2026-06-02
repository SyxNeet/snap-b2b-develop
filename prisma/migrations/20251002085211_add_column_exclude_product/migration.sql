-- CreateEnum
CREATE TYPE "ExcludeProductOption" AS ENUM ('SPECIFIC_PRODUCTS', 'SPECIFIC_COLLECTIONS');

-- AlterTable
ALTER TABLE "SettingB2BPricing" ADD COLUMN     "excludeProductOption" "ExcludeProductOption",
ADD COLUMN     "excludeProductsValue" JSONB,
ADD COLUMN     "isExcludeProducts" BOOLEAN DEFAULT false;
