-- DropIndex
DROP INDEX "SettingTaxDisplay_shop_key";

-- AlterTable
ALTER TABLE "SettingTaxDisplay" ADD COLUMN     "status" BOOLEAN NOT NULL DEFAULT true;
